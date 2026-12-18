/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as fs from "node:fs/promises"
import { resolve } from "node:path"

import type { JsonObject, JsonValue } from "@cptn-fizzbin/json"
import { isJsonArray, isJsonObject } from "@cptn-fizzbin/json"
import { merge } from "ts-deepmerge"
import YAML from "yaml"

import type { ConfiglyContext } from "./configlyContext.ts"
import type { ConfiglyLogger, ConfiglyLoggerFactoryContext } from "./configlyLogger.ts"
import { defaultLogger } from "./configlyLogger.ts"
import type { ConfigFileRef, LoaderOptions, ResolvedConfigFile } from "./loaderOptions.ts"
import { parseConfigFileRef } from "./loaderOptions.ts"
import type { ConfiglyPlugin, ConfiglyPluginObject } from "./plugins/index.ts"
import { plugins as builtInPlugins } from "./plugins/index.ts"
import type { TokenResolver } from "./tokens/resolver.ts"
import { buildProviderRegistry, createTokenResolver } from "./tokens/resolver.ts"

const resolvePlugins = (
  options: Pick<LoaderOptions, "plugins" | "middleware">,
  logger: ConfiglyLogger,
): ConfiglyPluginObject[] =>
  [...(options.plugins ?? []), ...(options.middleware ?? [])]
    .filter((plugin): plugin is ConfiglyPlugin => Boolean(plugin))
    .map((plugin) => (typeof plugin === "function" ? plugin({ configly: Configly, logger }) : plugin))

const resolveLogger = async (
  logger: LoaderOptions["logger"],
  ctx: ConfiglyLoggerFactoryContext,
): Promise<ConfiglyLogger> => {
  return (
    typeof logger === "function"
      ? await logger(ctx)
      : logger
  ) ?? defaultLogger
}

/** @public */
export const loadConfig = async <TOutput = JsonObject>(options: LoaderOptions<TOutput>): Promise<TOutput> => {
  if (options.configFiles.length === 0) {
    throw new Error("At least one config file must be provided")
  }

  const configFiles = options.configFiles.map((configFile) => {
    const { path, required } = parseConfigFileRef(configFile)
    return { path: resolve(path), required }
  })

  const logger = await resolveLogger(options.logger, { configFiles })
  const emptyStringAsUndefined = options.emptyStringAsUndefined ?? false

  const ctx: ConfiglyContext = { logger, emptyStringAsUndefined }
  const plugins = resolvePlugins(options, logger)

  const configObjects: JsonObject[] = []

  for (const { path, required } of configFiles) {
    logger.info(`Loading config file: ${path}`)

    const configObj = await loadFile(path, plugins, ctx).catch((err) => {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        if (required) {
          const error = new Error(`Required config file not found: ${path}`, { cause: err })
          logger.error(error)
          throw error
        } else {
          logger.info(`Optional config file not found, skipping: ${path}`)
          return {}
        }
      }

      throw err
    })

    configObjects.push(configObj)
  }

  logger.info(`Loaded ${configObjects.length} config file(s)`)

  return parseData({ ...options, logger, plugins, middleware: undefined, data: configObjects })
}

/** @public */
export interface ParseObjectOptions<TOutput> extends Omit<LoaderOptions<TOutput>, "configFiles"> {
  data: JsonObject[]
}

/** @public */
export const parseData = async <TOutput = JsonObject>(
  options: ParseObjectOptions<TOutput>,
): Promise<TOutput> => {
  const logger = await resolveLogger(options.logger, { configFiles: [] })
  const emptyStringAsUndefined = options.emptyStringAsUndefined ?? false

  const ctx: ConfiglyContext = { logger, emptyStringAsUndefined }
  const plugins = resolvePlugins(options, logger)

  logger.info(`Parsing config from ${options.data.length} source(s) with ${plugins.length} plugin(s)`)
  const mergedConfig = merge(...options.data)
  logger.debug(`Merged config has ${Object.keys(mergedConfig).length} top-level key(s)`)

  for (const plugin of plugins) {
    if (plugin.afterMerged) {
      logger.debug("Running afterMerged plugin")
      await plugin.afterMerged(mergedConfig, ctx)
    }
  }

  const parsed = await resolveAndParse(mergedConfig, plugins, ctx) as JsonObject

  if (options.schema) {
    logger.debug("Validating config against schema")
    const result = await options.schema["~standard"].validate(parsed)

    if (result.issues) {
      const prettyIssues = result.issues.map((i) => `- ${i.path?.join(".") || "$root"}: ${i.message}`).join("\n")
      const error = new Error(`Config validation failed:\n${prettyIssues}`)
      logger.error(error)
      throw error
    }

    logger.info("Config validated successfully")
    return result.value
  }

  logger.info("Config parsed successfully")
  return parsed as TOutput
}

/**
 * Reads and deep-merges the raw YAML objects of the given files, with no plugins,
 * token resolution or validation applied. Later files take precedence. Missing
 * optional files are skipped; missing required files throw.
 * Accepts the `configFiles` given to a logger factory as well as `ConfigFileRef`s.
 * @typeParam T - Expected shape of the merged config; an unchecked assertion, since nothing is validated.
 * @param configFiles - Files to read, in order.
 * @returns The merged raw config.
 * @throws If a required file is missing or a file is not a YAML object.
 * @public
 */
export const readRawConfig = async <T extends object = JsonObject>(
  configFiles: (ConfigFileRef | ResolvedConfigFile)[],
): Promise<T> => {
  const objects: JsonObject[] = []

  for (const configFile of configFiles) {
    const { path, required } = typeof configFile === "object" && "path" in configFile
      ? configFile
      : parseConfigFileRef(configFile)

    try {
      objects.push(await readConfigObject(path))
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT" && !required) {
        continue
      }
      throw err
    }
  }

  return merge(...objects) as T
}

/**
 * @deprecated Use {@link readRawConfig}.
 * @public
 */
export const loadMergedConfig = readRawConfig

const readConfigObject = async (filePath: string): Promise<JsonObject> => {
  const value = YAML.parse(await fs.readFile(filePath, "utf-8"))

  if (!isJsonObject(value)) {
    throw new Error(`Config file ${filePath} does not contain a valid YAML object`)
  }

  return value
}

const loadFile = async (
  filePath: string,
  plugins: ConfiglyPluginObject[],
  ctx: ConfiglyContext,
): Promise<JsonObject> => {
  ctx.logger.debug(`Reading config file: ${filePath}`)
  const yamlContent = await fs.readFile(filePath, "utf-8")
  const value = YAML.parse(yamlContent)

  if (!isJsonObject(value)) {
    const error = new Error(`Config file ${filePath} does not contain a valid YAML object`)
    ctx.logger.error(error)
    throw error
  }

  for (const plugin of plugins) {
    if (plugin.onFileLoaded) {
      ctx.logger.debug(`Running onFileLoaded plugin for ${filePath}`)
      await plugin.onFileLoaded(value, { ...ctx, filePath })
    }
  }

  return value
}

const resolveAndParse = async (
  value: JsonObject,
  plugins: ConfiglyPluginObject[],
  ctx: ConfiglyContext,
): Promise<JsonValue> => {
  const registry = buildProviderRegistry(plugins, ctx)
  const providers = [...registry.values()]
  const resolver = createTokenResolver(registry, ctx)

  ctx.logger.debug(`Resolving config values with providers: ${providers.map((p) => p.name).join(", ")}`)

  try {
    for (const provider of providers) {
      ctx.logger.debug(`Provider "${provider.name}" beforeResolve`)
      await provider.beforeResolve?.(ctx)
    }

    return await parseValue(value, plugins, ctx, resolver, "")
  } finally {
    for (const provider of providers) {
      try {
        ctx.logger.debug(`Provider "${provider.name}" afterResolve`)
        await provider.afterResolve?.(ctx)
      } catch (err) {
        ctx.logger.warn(
          `Provider "${provider.name}" cleanup failed: ${err instanceof Error ? err.message : "unknown error"}`,
        )
      }
    }
  }
}

const parseValue = async (
  value: JsonValue,
  plugins: ConfiglyPluginObject[],
  ctx: ConfiglyContext,
  resolver: TokenResolver,
  path: string,
): Promise<JsonValue> => {
  let parsedValue: JsonValue = value

  for (const plugin of plugins) {
    if (plugin.parseValue) {
      parsedValue = await plugin.parseValue(parsedValue, { ...ctx, path })
    }
  }

  if (typeof parsedValue === "string") {
    parsedValue = await resolver.resolve(parsedValue, path)
  }

  if (parsedValue === null || parsedValue === undefined) {
    return parsedValue
  }

  if (isJsonObject(parsedValue)) {
    for (const [key, childValue] of Object.entries(parsedValue)) {
      parsedValue[key] = await parseValue(childValue, plugins, ctx, resolver, path ? `${path}.${key}` : key)
    }
  } else if (isJsonArray(parsedValue)) {
    for (const [index, childValue] of parsedValue.entries()) {
      parsedValue[index] = await parseValue(childValue, plugins, ctx, resolver, `${path}[${index}]`)
    }
  }

  if (ctx.emptyStringAsUndefined && parsedValue === "") {
    ctx.logger.debug(`Empty string at "${path}" treated as undefined`)
    return undefined
  }

  return parsedValue
}

/** @public */
export interface ConfiglyInstance {
  loadConfig: typeof loadConfig
  readRawConfig: typeof readRawConfig
  /** @deprecated Use `readRawConfig`. */
  loadMergedConfig: typeof readRawConfig
  parseData: typeof parseData
  plugins: typeof builtInPlugins
  /** @deprecated Use `plugins`. */
  middleware: typeof builtInPlugins
  defaultLogger: typeof defaultLogger
}

/** @public */
export const Configly: ConfiglyInstance = {
  loadConfig,
  readRawConfig,
  loadMergedConfig: readRawConfig,
  parseData,
  plugins: builtInPlugins,
  middleware: builtInPlugins,
  defaultLogger,
}
