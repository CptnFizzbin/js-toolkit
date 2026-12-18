/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ConfiglyContext } from "#/configlyContext.ts"

/** @public */
export interface ConfiglyProviderContext extends ConfiglyContext {
  /** Config key path of the value being resolved, e.g. `database.hosts[0]`. */
  path: string
}

/**
 * A named source of string values referenced from config files with
 * `$!name{ref}` tokens. Configly owns the token grammar (defaults, casts,
 * optional and embedding); a provider only turns a `ref` into a value.
 *
 * @public
 */
export interface ConfiglyProvider {
  /** Name used in tokens, e.g. `secret` for `$!secret{…}`. */
  name: string

  /** When `true`, a plain `$!name{ref}` token may resolve to `''` instead of throwing. */
  allowEmpty?: boolean

  /**
   * Returns the value for `ref`, or `null`/`undefined` when it does not exist.
   * Throw for any other failure (auth, permissions, network) so that defaults
   * never mask an outage. Never put secret values in error messages.
   */
  resolve: (ref: string, ctx: ConfiglyProviderContext) => string | null | undefined | Promise<string | null | undefined>

  /** Called once at the start of every load, before any value is resolved. */
  beforeResolve?: (ctx: ConfiglyContext) => void | Promise<void>

  /** Called once at the end of every load, even when resolution failed. */
  afterResolve?: (ctx: ConfiglyContext) => void | Promise<void>
}
