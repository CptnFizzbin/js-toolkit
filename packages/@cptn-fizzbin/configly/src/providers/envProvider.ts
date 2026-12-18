import type { ConfiglyProvider } from "./configlyProvider.ts"

/** @internal */
export interface EnvProviderOptions {
  processEnv?: typeof process.env

  /** When `false`, a missing variable resolves to `''` instead of being missing. */
  throwWhenUndefined?: boolean
}

/** @internal */
export const createEnvProvider = ({
  processEnv = process.env,
  throwWhenUndefined = true,
}: EnvProviderOptions = {}): ConfiglyProvider => ({
  name: "env",
  allowEmpty: !throwWhenUndefined,
  resolve: (ref, { logger, path }) => {
    const value = processEnv[ref]
    if (value === undefined) {
      logger.debug(`Environment variable "${ref}" is not set (at "${path}")`)
    }

    return value ?? (throwWhenUndefined ? undefined : "")
  },
})
