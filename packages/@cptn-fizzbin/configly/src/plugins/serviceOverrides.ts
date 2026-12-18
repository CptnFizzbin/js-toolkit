/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonObject, JsonValue } from "@cptn-fizzbin/json"
import { isJsonObject } from "@cptn-fizzbin/json"

import type { ConfiglyContext } from "#/configlyContext.ts"
import type { ConfiglyLogger } from "#/configlyLogger.ts"
import { defaultLogger } from "#/configlyLogger.ts"

import type { ConfiglyPluginObject } from "./configlyPlugin.ts"

/** @public */
export type ServiceOverridesOptions = {
  service: string
  ignoreKeys?: readonly string[]
}

/** @public */
export interface ServiceOverridesPlugin extends ConfiglyPluginObject {
  onFileLoaded: (value: JsonObject, ctx?: ConfiglyContext & { filePath: string }) => void
}

/**
 * @deprecated Use {@link ServiceOverridesPlugin}.
 * @public
 */
export type ServiceOverridesMiddleware = ServiceOverridesPlugin

/** @public */
export const defaultIgnoredKeys = [
  "$file",
  "$url",
] as const

/** @public */
export const serviceOverrides = ({
  service,
  ignoreKeys = defaultIgnoredKeys,
}: ServiceOverridesOptions): ServiceOverridesPlugin => {
  const isServiceKey = (key: string) => key.startsWith("$") && !ignoreKeys.includes(key)

  const resolveServiceOverride = (value: JsonValue, logger: ConfiglyLogger, path: string): JsonValue => {
    if (!isJsonObject(value)) return value

    const keys = Object.keys(value)
    const serviceKeys = keys.filter((key) => isServiceKey(key))
    const regularKeys = keys.filter((key) => !isServiceKey(key))

    if (serviceKeys.length === 0) {
      for (const key in value) {
        value[key] = resolveServiceOverride(value[key], logger, path ? `${path}.${key}` : key)
      }

      return value
    }

    if (regularKeys.length > 0) {
      const error = new Error(
        `Invalid config value: object contains both regular keys (${regularKeys.join(", ")}) `
        + `and service override keys (${serviceKeys.join(", ")}). Mixed objects are not supported.`,
      )
      logger.error(error, `Mixed regular and service override keys at "${path}"`)
      throw error
    }

    const serviceKey = "$" + service
    if (serviceKey in value) {
      logger.debug(`Applying service override "${serviceKey}" at "${path}"`)
      return value[serviceKey]
    }

    logger.debug(`No override for service "${service}" at "${path}" (available: ${serviceKeys.join(", ")}); value removed`)
    return undefined
  }

  return {
    onFileLoaded: (value, ctx) => {
      const logger = ctx?.logger ?? defaultLogger
      logger.debug(`Resolving service overrides for "${service}" in ${ctx?.filePath ?? "<unknown>"}`)
      for (const key in value) {
        value[key] = resolveServiceOverride(value[key], logger, key)
      }
    },
  }
}
