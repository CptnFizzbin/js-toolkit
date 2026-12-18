/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonObject } from "@cptn-fizzbin/json"
import type { StandardSchemaV1 } from "@standard-schema/spec"

import type { ConfiglyLogger, ConfiglyLoggerFactory } from "./configlyLogger.ts"
import type { ConfiglyPlugin } from "./plugins/index.ts"

/** @public */
export type ConfigFileRef = string | { required: string } | { optional: string }

/** A config file with its path and whether it must exist. @public */
export interface ResolvedConfigFile {
  /** Absolute when provided by a logger factory. */
  path: string
  required: boolean
}

/** @internal */
export const parseConfigFileRef = (configFile: ConfigFileRef): { path: string; required: boolean } => {
  if (typeof configFile === "string") {
    return { path: configFile, required: true }
  } else if ("required" in configFile) {
    return { path: configFile.required, required: true }
  } else {
    return { path: configFile.optional, required: false }
  }
}

/** @public */
export interface LoaderOptions<TOutput = JsonObject> {
  configFiles: ConfigFileRef[]
  /**
   * Plugins and plugin factories, run in array order; each factory is called once per load.
   * `false`, `null` and `undefined` entries are ignored, so `ENABLED && plugin()` is allowed.
   */
  plugins?: (ConfiglyPlugin | false | null | undefined)[]
  /**
   * @deprecated Use `plugins`. Entries are applied after those in `plugins`.
   */
  middleware?: (ConfiglyPlugin | false | null | undefined)[]
  /** A logger, or a factory called once per load with the resolved config files before any are loaded. */
  logger?: ConfiglyLogger | ConfiglyLoggerFactory
  schema?: StandardSchemaV1<JsonObject, TOutput>
  emptyStringAsUndefined?: boolean
}
