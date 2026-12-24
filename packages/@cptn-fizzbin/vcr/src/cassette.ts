import fs from "node:fs/promises"
import path from "node:path"

import type { JsonValue } from "@cptn-fizzbin/json"

import { EndOfTapeError } from "./errors/endOfTapeError.ts"
import { NoTrackError } from "./errors/noTrackError.ts"

/**
 * Reads and writes a single JSON cassette file, tracking a per-key playback
 * position so repeated reads of the same key return successive recorded
 * values in the order they were written.
 *
 * @public
 */
export class Cassette {
  private readonly cassetteFile: string
  private data = new Map<string, JsonValue[]>()

  private readonly readIndexes = new Map<string, number>()

  private constructor(cassetteFile: string) {
    this.cassetteFile = path.resolve(cassetteFile)
  }

  /**
   * Loads the cassette at `cassetteFile`, or returns an empty cassette if
   * the file does not yet exist.
   *
   * @public
   */
  public static async load(cassetteFile: string): Promise<Cassette> {
    const cassette = new Cassette(cassetteFile)

    if (await cassette.exists()) {
      await cassette.load()
    }

    return cassette
  }

  /** @public */
  public async exists(): Promise<boolean> {
    try {
      await fs.stat(this.cassetteFile)
      return true
    } catch {
      return false
    }
  }

  /**
   * Reads the cassette file from disk, replacing any in-memory data.
   *
   * @public
   */
  public async load(): Promise<void> {
    const parsed = JSON.parse(await fs.readFile(this.cassetteFile, "utf-8")) as Record<
      string,
      JsonValue[]
    >
    this.data = new Map<string, JsonValue[]>(Object.entries(parsed))
  }

  /**
   * Persists the current in-memory data to the cassette file, creating
   * parent directories as needed.
   *
   * @public
   */
  public async save(): Promise<void> {
    await fs.mkdir(path.dirname(this.cassetteFile), { recursive: true })
    await fs.writeFile(
      this.cassetteFile,
      JSON.stringify(Object.fromEntries(this.data), null, 2),
    )
  }

  /**
   * Resets every key's playback position to the start, so subsequent reads
   * replay the recorded values from the beginning.
   *
   * @public
   */
  public rewind(): void {
    this.readIndexes.clear()
  }

  /**
   * Returns the next recorded value for `key`, advancing that key's
   * playback position. Throws if `key` has no recorded data or if the end
   * of the tape has been reached.
   *
   * @public
   */
  public getNext(key: string): unknown {
    const index = this.readIndexes.get(key) ?? 0
    const track = this.data.get(key)

    if (!track) throw new NoTrackError(key)
    if (!this.hasNext(key)) throw new EndOfTapeError(key)

    const value = track[index]
    this.readIndexes.set(key, index + 1)
    return value
  }

  /** @public */
  public hasKey(key: string): boolean {
    return this.data.has(key)
  }

  /**
   * Returns whether another recorded value is available for `key` at its
   * current playback position.
   *
   * @public
   */
  public hasNext(key: string): boolean {
    const index = this.readIndexes.get(key) ?? 0
    const track = this.data.get(key)
    return !!track && index < track.length
  }

  /**
   * Appends `value` as the next recorded value for `key`, advancing that
   * key's playback position.
   *
   * Note: this method does not persist the cassette to disk; call {@link Cassette.save} to do that.
   *
   * @public
   */
  public setNext(key: string, value: unknown): void {
    const index = this.readIndexes.get(key) ?? 0
    let track = this.data.get(key)

    if (!track) {
      track = []
      this.data.set(key, track)
    }

    track[index] = value as JsonValue
    this.readIndexes.set(key, index + 1)
  }
}
