/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from "node:path"

import type { JsonValue } from "@cptn-fizzbin/json"

import { Cassette } from "./cassette.ts"
import { CassetteInUseError } from "./errors/cassetteInUseError.ts"
import { NoCassetteLoadedError } from "./errors/noCassetteLoadedError.ts"
import type { Sanitizer } from "./lib/sanitizer.ts"
import { sanitizeValue } from "./lib/sanitizer.ts"
import { defaultSanitizers } from "./sanitizers/defaultSanitizers.ts"
import type { VcrLogger } from "./vcrLogger.ts"
import { noopVcrLogger } from "./vcrLogger.ts"
import type { VcrMode } from "./vcrMode.ts"
import { defaultVcrMode, VcrModes } from "./vcrMode.ts"

/**
 * Options accepted by the `wrap*` methods of {@link VCR}.
 *
 * @public
 */
export interface VcrWrapperOptions<TData = JsonValue> {
  /**
   * Transforms a value before it is recorded and returned. Only applied in
   * recording modes; in playback mode the value is returned exactly as it
   * was recorded.
   */
  sanitizer?: (value: TData) => TData

  /**
   * Additional {@link Sanitizer}s applied (deeply) after `sanitizer` and
   * after any sanitizers configured on {@link VcrOptions}.
   */
  sanitizers?: readonly Sanitizer[]

  /** Overrides {@link VcrOptions.passthroughDuringUpdate} for this call. */
  passthroughDuringUpdate?: boolean
}

const defaultSanitizer = <TData>(value: TData) => value

/** @public */
export interface VcrOptions {
  cassettesDir: string
  mode?: VcrMode

  /** Sanitizers applied to every recorded value. Defaults to {@link defaultSanitizers}; pass `[]` to disable. */
  sanitizers?: readonly Sanitizer[]

  /**
   * In `update` mode, return the live (unsanitized) value to the caller
   * while still recording the sanitized value to the cassette. Has no effect
   * in other modes. Defaults to `false`.
   */
  passthroughDuringUpdate?: boolean

  /** Receives debug messages (cassette names, keys, modes; never recorded values). Defaults to a no-op. */
  logger?: VcrLogger
}

/**
 * Records or replays the results of arbitrary function calls to and from
 * JSON cassette files, so tests can exercise non-deterministic or expensive
 * operations (HTTP calls, random IDs, timestamps, etc.) deterministically.
 *
 * @public
 */
export class VCR {
  public readonly mode: VcrMode
  private readonly cassettesDir: string
  private readonly sanitizers: readonly Sanitizer[]
  private readonly passthroughDuringUpdate: boolean
  private readonly logger: VcrLogger
  private currentCassette: Cassette | null = null

  constructor({
    cassettesDir,
    mode,
    sanitizers = defaultSanitizers,
    passthroughDuringUpdate = false,
    logger = noopVcrLogger,
  }: VcrOptions) {
    this.sanitizers = sanitizers
    this.passthroughDuringUpdate = passthroughDuringUpdate
    this.logger = logger
    this.cassettesDir = path.resolve(cassettesDir)
    this.mode = mode ?? defaultVcrMode
    this.logger.debug(`VCR initialised: mode=${this.mode} cassettesDir=${this.cassettesDir}`)
  }

  private get cassette() {
    if (!this.currentCassette) {
      throw new NoCassetteLoadedError("Please call VCR.use() to load a cassette before recording or playing back data.")
    }

    return this.currentCassette
  }

  /**
   * Loads the cassette named `cassetteName` from the configured cassettes
   * directory and makes it the active cassette for subsequent `wrap*` calls.
   *
   * @public
   */
  public async use(cassetteName: string) {
    if (this.currentCassette) {
      throw new CassetteInUseError("Please call VCR.done() before using a new cassette.")
    }

    const cassetteFile = path.resolve(this.cassettesDir, cassetteName)
    this.currentCassette = await Cassette.load(cassetteFile)
    this.logger.debug(`Loaded cassette: ${cassetteFile}`)

    return {
      done: () => this.done(),
    }
  }

  /**
   * Persists the active cassette (unless in playback mode) and clears it,
   * allowing a new cassette to be loaded via {@link VCR.use}.
   *
   * @public
   */
  public async done() {
    if (this.mode !== "playback" && this.currentCassette) {
      await this.currentCassette.save()
      this.logger.debug("Saved cassette")
    } else {
      this.logger.debug(`Released cassette without saving (mode=${this.mode})`)
    }

    this.currentCassette = null
  }

  /**
   * Records the return value of `fn` under `key`, or in playback mode
   * returns the corresponding recorded value without invoking `fn`.
   *
   * @public
   */
  public wrap<TData = JsonValue>(
    key: string,
    fn: () => TData,
    options: VcrWrapperOptions<TData> = {},
  ): TData {
    if (this.mode === VcrModes.DryRun) return fn()

    if (this.isPlaybackModeForKey(key)) {
      return this.cassette.getNext(key) as TData
    }

    const live = fn()
    const recorded = this.sanitize(live, options)
    this.cassette.setNext(key, recorded)
    return this.shouldReturnLive(options) ? live : recorded
  }

  /**
   * Async counterpart to {@link VCR.wrap} for functions returning a promise.
   *
   * @public
   */
  public async wrapAsync<TData = JsonValue>(
    key: string,
    fn: () => Promise<TData>,
    options: VcrWrapperOptions<TData> = {},
  ): Promise<TData> {
    if (this.mode === VcrModes.DryRun) return fn()

    if (this.isPlaybackModeForKey(key)) {
      return this.cassette.getNext(key) as TData
    }

    const live = await fn()
    const recorded = this.sanitize(live, options)
    this.cassette.setNext(key, recorded)
    return this.shouldReturnLive(options) ? live : recorded
  }

  /**
   * Records each value yielded by `fn`'s generator under `key`, or in
   * playback mode replays the recorded sequence without invoking `fn`.
   *
   * @public
   */
  public wrapGenerator<TData = JsonValue>(
    key: string,
    fn: () => Generator<TData, void, unknown>,
    options: VcrWrapperOptions<TData> = {},
  ): Generator<TData, void, unknown> {
    if (this.mode === VcrModes.DryRun) return fn()

    let recording: TData[] = []

    if (this.isPlaybackModeForKey(key)) {
      recording = this.cassette.getNext(key) as TData[]
      return (function* playback() {
        for (const value of recording) {
          yield value as TData
        }
      })()
    }

    // We set the reference to the recording array before we start yielding
    // values, so that if the generator is only partially consumed, we still
    // record what was yielded.
    this.cassette.setNext(key, recording)

    const sanitize = (value: TData) => this.sanitize(value, options)
    const returnLive = this.shouldReturnLive(options)

    return (function* record() {
      for (const live of fn()) {
        const recorded = sanitize(live)
        recording.push(recorded)
        yield returnLive ? live : recorded
      }
    })()
  }

  /**
   * Async-generator counterpart to {@link VCR.wrapGenerator}.
   *
   * @public
   */
  public wrapAsyncGenerator<TData = JsonValue>(
    key: string,
    fn: () => AsyncGenerator<TData, void, unknown>,
    options: VcrWrapperOptions<TData> = {},
  ): AsyncGenerator<TData, void, unknown> {
    if (this.mode === VcrModes.DryRun) return fn()

    let recording: TData[] = []

    if (this.isPlaybackModeForKey(key)) {
      recording = this.cassette.getNext(key) as TData[]
      return (async function* playback() {
        for (const value of recording) {
          yield value as TData
        }
      })()
    }

    this.cassette.setNext(key, recording)

    const sanitize = (value: TData) => this.sanitize(value, options)
    const returnLive = this.shouldReturnLive(options)

    return (async function* record() {
      for await (const live of fn()) {
        const recorded = sanitize(live)
        recording.push(recorded)
        yield returnLive ? live : recorded
      }
    })()
  }

  private sanitize<TData>(value: TData, options: VcrWrapperOptions<TData>): TData {
    const { sanitizer = defaultSanitizer, sanitizers = [] } = options
    return sanitizeValue(sanitizer(value), [...this.sanitizers, ...sanitizers])
  }

  private shouldReturnLive(options: Pick<VcrWrapperOptions, "passthroughDuringUpdate">): boolean {
    return this.mode === VcrModes.Update && (options.passthroughDuringUpdate ?? this.passthroughDuringUpdate)
  }

  private isPlaybackModeForKey(key: string): boolean {
    const playback = this.resolvePlayback(key)
    this.logger.debug(`${playback ? "Playing back" : "Recording"} key "${key}" (mode=${this.mode})`)
    return playback
  }

  private resolvePlayback(key: string): boolean {
    if (this.mode === "playback") {
      // always playback in playback mode, even if the key doesn't exist
      return true
    }

    if (this.mode === "record") {
      // playback if the key already exists, otherwise record
      return this.cassette.hasKey(key)
    }

    return false
  }
}
