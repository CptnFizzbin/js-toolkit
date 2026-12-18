/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ConfiglyProvider } from "#/providers/configlyProvider.ts"
import { createEnvProvider } from "#/providers/envProvider.ts"

import type { ConfiglyPluginObject } from "./configlyPlugin.ts"

/** @public */
export interface EnvVariablesPlugin extends ConfiglyPluginObject {
  providers: [ConfiglyProvider]
}

/**
 * @deprecated Use {@link EnvVariablesPlugin}.
 * @public
 */
export type EnvVariablesMiddleware = EnvVariablesPlugin

/** @public */
export interface EnvVariablesOptions {
  /** The environment variables to use for substitution. Defaults to `process.env`. */
  processEnv?: typeof process.env

  /**
   * When `true` (default), a `$!env{VAR}` / `${VAR}` / `$VAR` reference with no
   * matching environment variable and no default throws. When `false`, a
   * missing variable resolves to `''`.
   */
  throwWhenUndefined?: boolean
}

/**
 * Configures the built-in `env` provider (`$!env{VAR}`, `${VAR}`, `$VAR`).
 * @public
 */
export const envVariables = (options: EnvVariablesOptions = {}): EnvVariablesPlugin => ({
  providers: [createEnvProvider(options)],
})
