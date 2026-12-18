/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonObject, JsonValue } from "@cptn-fizzbin/json"

import type { ConfiglyContext } from "#/configlyContext.ts"
import type { ConfiglyLogger } from "#/configlyLogger.ts"
import type { ConfiglyInstance } from "#/loader.ts"
import type { ConfiglyProvider } from "#/providers/configlyProvider.ts"

/**
 * Context handed to a {@link ConfiglyPluginFactory}.
 * @public
 */
export interface PluginContext {
  configly: ConfiglyInstance
  /** The logger in use, with the default already applied. */
  logger: ConfiglyLogger
}

/**
 * Builds a plugin from a {@link PluginContext}, e.g. so the logger can be
 * passed down into the plugin.
 * @public
 */
export type ConfiglyPluginFactory = (ctx: PluginContext) => ConfiglyPluginObject

/**
 * A plugin, or a factory that builds one.
 * @public
 */
export type ConfiglyPlugin = ConfiglyPluginObject | ConfiglyPluginFactory

/**
 * @deprecated Use {@link PluginContext}.
 * @public
 */
export type MiddlewareContext = PluginContext

/**
 * @deprecated Use {@link ConfiglyPluginFactory}.
 * @public
 */
export type MiddlewareFactory = ConfiglyPluginFactory

/**
 * @deprecated Use {@link ConfiglyPluginObject}.
 * @public
 */
export type ConfiglyMiddleware = ConfiglyPluginObject

/** @public */
export interface ConfiglyPluginObject {
  /**
   * Called after a config file has been loaded, but before any values have been
   * parsed. Can be used to modify the config object before it is used.
   */
  onFileLoaded?: (config: JsonObject, ctx: ConfiglyContext & { filePath: string }) => void | Promise<void>

  /**
   * Called after all config files have been loaded and merged, but before any
   * values have been parsed. Can be used to modify the merged config object
   * before it is used.
   */
  afterMerged?: (value: JsonObject, ctx: ConfiglyContext) => void | Promise<void>

  /**
   * Called for each value that is parsed from the config files. Can be used to
   * modify the value before it is used.
   */
  parseValue?: (value: JsonValue, ctx: ConfiglyContext & { path: string }) => JsonValue | Promise<JsonValue>

  /**
   * Providers for `$!name{ref}` tokens. Tokens are resolved after every
   * plugin's `parseValue`, regardless of plugin order. Provider names
   * must be unique; a provider named `env` replaces the built-in one.
   */
  providers?: ConfiglyProvider[]
}
