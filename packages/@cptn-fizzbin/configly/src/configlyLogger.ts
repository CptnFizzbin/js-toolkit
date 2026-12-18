import type { ResolvedConfigFile } from "./loaderOptions.ts"

/** @public */
export interface ConfiglyLogger {
  info: (message: string) => void
  debug: (message: string) => void
  warn: (message: string) => void

  error(message: string): void

  error(error: Error, ...meta: unknown[]): void
}

/** @public */
export const defaultLogger: ConfiglyLogger = {
  info: () => {},
  debug: () => {},
  warn: () => {},
  error: () => {},
}

/** @public */
export interface ConfiglyLoggerFactoryContext {
  /** The config files that will be loaded, in load order, with absolute paths. Empty for `parseData`. */
  configFiles: ResolvedConfigFile[]
}

/**
 * Builds the logger before any config is loaded, so it can bootstrap itself
 * (e.g. by reading logging settings from the config files).
 * @public
 */
export type ConfiglyLoggerFactory = (
  ctx: ConfiglyLoggerFactoryContext,
) => ConfiglyLogger | Promise<ConfiglyLogger>
