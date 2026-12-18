import type { ConfiglyLogger } from "./configlyLogger.ts"

/** @public */
export interface ConfiglyContext {
  logger: ConfiglyLogger
  emptyStringAsUndefined: boolean
}
