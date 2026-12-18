import { envVariables } from "./envVariables.ts"
import { resolveFilepath } from "./resolveFilepath.ts"
import { serviceOverrides } from "./serviceOverrides.ts"

export type * from "./configlyPlugin.ts"
export * from "./envVariables.ts"
export * from "./serviceOverrides.ts"
export * from "./resolveFilepath.ts"

/** @public */
export const plugins = {
  envVariables,
  serviceOverrides,
  resolveFilepath,
}

/**
 * @deprecated Use {@link plugins}.
 * @public
 */
export const middleware = plugins
