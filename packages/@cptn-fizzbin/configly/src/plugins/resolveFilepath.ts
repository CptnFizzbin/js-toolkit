/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from "node:path"

import type { JsonObject, JsonValue } from "@cptn-fizzbin/json"
import { isJsonObject, JsonUtils } from "@cptn-fizzbin/json"

import type { ConfiglyContext } from "#/configlyContext.ts"

import type { ConfiglyPluginObject } from "./configlyPlugin.ts"

/** @public */
export const RESOLVE_CONFIG_FILE = "__config_file__"

/** @public */
export const RESOLVE_WORKING_DIR = "__working_dir__"

/** @public */
export type ResolvePathOption = typeof RESOLVE_CONFIG_FILE | typeof RESOLVE_WORKING_DIR

/** @public */
export interface ResolutionOptions {
  /**
   * key specific override for the base path to resolve relative file paths
   * against.
   *
   * If set to `__config_file__` (default) it will resolve relative to the config file,
   * otherwise it will use the provided string as the base path.
   *
   * If set to `__working_dir__` it will resolve relative to the process's working directory,
   */
  relativeTo?: ResolvePathOption | string

  /**
   * if true, the value must be an absolute path, if false (default) it will be
   * resolved relative to the base path if it's not already absolute.
   *
   * Setting this to true will throw an error if the value is not an absolute
   * path, even if a base path is provided.
   */
  requireAbsolutePath?: boolean
}

/** @public */
export interface ResolveKey extends ResolutionOptions {
  /**
   * key to resolve as file path, supports nested keys using dot notation
   *
   * @example 'logging.logsDir' or 'server.tls.certPath'
   */
  key: string
}

/** @public */
export interface ResolveFilepathOptions extends ResolutionOptions {
  /**
   * list of specific keys to treat as file paths. Supports nested keys using dot
   * notation. If a value is a string and the key matches one of these keys, the
   * value will be resolved as a file path.
   *
   * This is useful for cases where you want to explicitly specify which keys
   * should be treated as file paths, rather than relying on prefixes.
   *
   * @example
   * ```ts
   * [
   *   'logging.logFile',
   *   'sslCertPath',
   *   { key: 'sslKeyPath', relativeTo: ResolvePath.CONFIG_FILE }
   * ]
   * ```
   */
  resolveKeys?: (string | ResolveKey)[]

  /**
   * list of prefixes to resolve as file paths, if a value is a string that starts
   * with one of these prefixes, the prefix will be stripped and the rest of the
   * value will be resolved as a file path. This is useful for cases where you
   * want to explicitly indicate that a value should be resolved as a file path,
   * even if it doesn't match one of the keys specified in resolveKeys.
   *
   * @default ['file:', '@file:']
   */
  autoResolvePrefix?: string[]

  /**
   * Child key names that mark a value as a file path to resolve. When a config
   * key ends with one of these suffixes, its value is resolved to an absolute
   * path and promoted to the parent key, replacing the sentinel key entirely.
   *
   * Prefer this over `autoResolvePrefix` when the file path is nested inside a
   * larger config object, and you can't control the value's string format.
   *
   * @default ['$file']
   *
   * @example
   * ```yaml
   * # Input
   * logging:
   *   logFile:
   *     $file: './logs'
   * ---
   * # Resolved
   * logging:
   *   logFile: '/absolute/path/to/logs'
   * ```
   */
  autoResolveKey?: string[]
}

/** @public */
export interface ResolveFilePathPlugin extends ConfiglyPluginObject {
  onFileLoaded: (config: JsonObject, ctx: ConfiglyContext & { filePath: string }) => void
  parseValue: (value: JsonValue, ctx: ConfiglyContext) => JsonValue
}

/**
 * @deprecated Use {@link ResolveFilePathPlugin}.
 * @public
 */
export type ResolveFilePathMiddleware = ResolveFilePathPlugin

type FileRef = {
  __file__: {
    relativeTo: string
    target: string
    requireAbsolutePath?: boolean
  }
}

const createFileRef = (target: string, relativeTo: string, requireAbsolutePath?: boolean): FileRef => ({
  __file__: { relativeTo, target, requireAbsolutePath },
})

const isFileRef = (value: JsonValue): value is FileRef => {
  return isJsonObject(value)
    && "__file__" in value
    && isJsonObject(value.__file__)
    && typeof value.__file__.relativeTo === "string"
    && typeof value.__file__.target === "string"
}

/**
 * Plugin to resolve file paths in the server configuration.
 * @public
 */
export const resolveFilepath = ({
  relativeTo = RESOLVE_CONFIG_FILE,
  requireAbsolutePath = false,
  resolveKeys = [],
  autoResolveKey = ["$file"],
  autoResolvePrefix = ["file:", "@file:"],
}: ResolveFilepathOptions = {}): ResolveFilePathPlugin => {
  const getBasePath = (resolveFrom: ResolvePathOption | string, filePath: string): string => {
    switch (resolveFrom) {
      case RESOLVE_CONFIG_FILE:
        return path.resolve(path.dirname(filePath))
      case RESOLVE_WORKING_DIR:
        return path.resolve(process.cwd())
      default:
        return path.resolve(resolveFrom)
    }
  }

  return {
    onFileLoaded: (config, { logger, filePath }) => {
      const result = JsonUtils.deepMap(config, (value, { fullKey }) => {
        // autoResolveKey: an object containing a sentinel child key gets promoted
        // to a FileRef at the parent level rather than marking the child itself.
        if (isJsonObject(value)) {
          const sentinelKey = autoResolveKey.find((k) => k in value && typeof value[k] === "string")

          if (sentinelKey) {
            logger.debug(`Found autoResolveKey sentinel "${sentinelKey}" at key "${fullKey}", resolving as file path`)

            const pathValue = value[sentinelKey] as string
            const basePath = getBasePath(relativeTo, filePath)
            return createFileRef(pathValue, basePath, requireAbsolutePath)
          }

          return value
        }

        if (typeof value !== "string") return value

        const matchedResolveKey = resolveKeys.find(
          (rk) => rk === fullKey || (typeof rk === "object" && rk.key === fullKey),
        )
        if (matchedResolveKey) {
          logger.debug(`Key "${fullKey}" matches resolveKeys, resolving as file path`)

          const opts = typeof matchedResolveKey === "string"
            ? { relativeTo, requireAbsolutePath }
            : { relativeTo, requireAbsolutePath, ...matchedResolveKey }
          const basePath = getBasePath(opts.relativeTo, filePath)
          return createFileRef(value, basePath, opts.requireAbsolutePath)
        }

        // autoResolvePrefix: match against the value string, strip the prefix
        const prefix = autoResolvePrefix.find((p) => value.startsWith(p))
        if (prefix) {
          logger.debug(`Key "${fullKey}" matches autoResolvePrefix, resolving as file path`)

          const stripped = value.slice(prefix.length)
          const basePath = getBasePath(relativeTo, filePath)
          return createFileRef(stripped, basePath, requireAbsolutePath)
        }

        return value
      }) as JsonObject

      Object.assign(config, result)
    },

    parseValue: (value, { logger }) => {
      if (!isFileRef(value)) return value
      const { relativeTo: fileRelativeTo, target, requireAbsolutePath: mustBeAbsolute } = value.__file__

      if (mustBeAbsolute && !path.isAbsolute(target)) {
        throw new Error(`Value must be an absolute path, but got "${target}"`)
      }

      if (path.isAbsolute(target)) {
        logger.debug(`Resolved absolute file path: ${target}`)
        return target
      } else {
        const resolvedPath = path.resolve(fileRelativeTo, target)
        logger.debug(`Resolved file path: ${resolvedPath}`)
        return resolvedPath
      }
    },
  }
}
