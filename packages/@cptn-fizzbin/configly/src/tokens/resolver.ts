/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonValue } from "@cptn-fizzbin/json"

import type { ConfiglyContext } from "#/configlyContext.ts"
import type { ConfiglyPluginObject } from "#/plugins/configlyPlugin.ts"
import type { ConfiglyProvider } from "#/providers/configlyProvider.ts"
import { createEnvProvider } from "#/providers/envProvider.ts"

import type { Segment, Token, TokenCast } from "./grammar.ts"
import { parseSegments, TokenSyntaxError } from "./grammar.ts"

/**
 * Builds the provider registry for one load: the built-in `env` provider
 * (replaced when a plugin supplies its own) plus all plugin providers.
 * @internal
 */
export const buildProviderRegistry = (
  plugins: ConfiglyPluginObject[],
  ctx: ConfiglyContext,
): Map<string, ConfiglyProvider> => {
  const registry = new Map<string, ConfiglyProvider>()
  const env = createEnvProvider()
  registry.set(env.name, env)

  const registered = new Set<string>()
  for (const plugin of plugins) {
    for (const provider of plugin.providers ?? []) {
      if (registered.has(provider.name)) {
        throw new Error(`Duplicate configly provider "${provider.name}"`)
      }
      registered.add(provider.name)
      if (registry.has(provider.name)) {
        ctx.logger.info(`Configly provider "${provider.name}" replaces the built-in provider`)
      }
      registry.set(provider.name, provider)
      ctx.logger.debug(`Registered configly provider "${provider.name}"`)
    }
  }

  return registry
}

const castValue = (value: string, cast: TokenCast): JsonValue => {
  switch (cast) {
    case "string":
      return value
    case "int": {
      if (!/^[+-]?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
        throw new TokenSyntaxError("value cannot be cast to int")
      }
      return Number(value)
    }
    case "bool": {
      const lower = value.toLowerCase()
      if (lower === "true") return true
      if (lower === "false") return false
      throw new TokenSyntaxError("value cannot be cast to bool")
    }
  }
}

/** @internal */
export interface TokenResolver {
  resolve: (value: string, path: string) => Promise<JsonValue | undefined>
}

/** @internal */
export const createTokenResolver = (
  registry: Map<string, ConfiglyProvider>,
  ctx: ConfiglyContext,
): TokenResolver => {
  const resolveToken = async (token: Token, path: string, whole: boolean): Promise<string | undefined> => {
    const provider = registry.get(token.provider)
    if (!provider) {
      throw new TokenSyntaxError(`unknown provider "${token.provider}"`)
    }

    ctx.logger.debug(`Resolving $!${token.provider}{…} at "${path}"`)
    const raw = await (async () => provider.resolve(token.ref, { ...ctx, path }))().catch((err: unknown) => {
      const error = err instanceof Error ? err : new Error(String(err))
      ctx.logger.error(error, `Provider "${token.provider}" failed to resolve ref "${token.ref}" at "${path || "$root"}"`)
      throw error
    })
    const missing = raw === null || raw === undefined

    if (token.default && (missing || (token.default.whenEmpty && raw === ""))) {
      ctx.logger.debug(`Using default for $!${token.provider}{…} at "${path}"`)
      return token.default.text
    }

    if (missing) {
      if (token.optional) {
        ctx.logger.debug(`Optional $!${token.provider}{…} at "${path}" has no value`)
        return whole ? undefined : ""
      }
      throw new Error(`no value found for $!${token.provider}{${token.ref}}`)
    }

    if (raw === "" && !token.optional && !token.default && !provider.allowEmpty) {
      throw new Error(`empty value found for $!${token.provider}{${token.ref}}`)
    }

    return raw
  }

  const resolveSegments = async (segments: Segment[], path: string): Promise<JsonValue | undefined> => {
    if (segments.length === 1 && segments[0].type === "token") {
      const token = segments[0]
      const value = await resolveToken(token, path, true)
      if (value === undefined) return undefined
      return token.cast ? castValue(value, token.cast) : value
    }

    let result = ""
    for (const segment of segments) {
      result += segment.type === "literal" ? segment.text : (await resolveToken(segment, path, false)) ?? ""
    }
    return result
  }

  return {
    resolve: async (value, path) => {
      if (!value.includes("$")) return value

      try {
        return await resolveSegments(parseSegments(value), path)
      } catch (err) {
        const reason = err instanceof Error ? err.message : "unknown error"
        const kind = err instanceof TokenSyntaxError ? "syntax error" : "resolution error"
        const error = new Error(`Cannot resolve config value at "${path || "$root"}": ${reason}`, { cause: err })
        ctx.logger.error(error, `${kind} while resolving config value at "${path || "$root"}"`)
        throw error
      }
    },
  }
}
