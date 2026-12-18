/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * The available cassette recording strategies for a {@link VCR} instance.
 *
 * @public
 */
export const VcrModes = {
  /** Does not read from or write to the cassette; all requests are passed through to the underlying service. */
  DryRun: "dry-run" as const,

  /** Reads from the cassette and returns recorded responses; throws if no recording exists for a key. */
  Playback: "playback" as const,

  /** Records new interactions to the cassette, or replays them if a prior recording already exists for the key. */
  Record: "record" as const,

  /** Re-records interactions into an existing cassette, overwriting prior values while preserving unrelated keys. */
  Update: "update" as const,
}

/** @public */
export type VcrMode = typeof VcrModes[keyof typeof VcrModes]

/** @public */
export const isVcrMode = (value: unknown): value is VcrMode => {
  return Object.values(VcrModes).includes(value as VcrMode)
}

/** @internal */
function getDefaultVcrMode(): VcrMode {
  if (process.env.VCR_MODE && isVcrMode(process.env.VCR_MODE)) {
    return process.env.VCR_MODE
  }

  return VcrModes.Playback
}

/** @internal */
export const defaultVcrMode = getDefaultVcrMode()
