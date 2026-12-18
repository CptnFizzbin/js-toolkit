import type { ESLint } from "eslint"

import { configFactory } from "./configFactory.ts"
import { configs } from "./configs.ts"
import { plugin } from "./plugin.ts"

export type { ConfigFactoryOptions } from "./configFactory.ts"
export {
  createRecommendedConfig,
  detectModuleType,
  detectPathAliases,
  detectPrettier,
  detectReact,
  detectTypescript,
} from "./configs.ts"
export type { ModuleType } from "./configs.ts"

export {
  configFactory,
  configs,
  plugin,
}

/**
 * Explicitly typed so the declaration emitter doesn't need to infer (and inline)
 * the `plugin` shape, which transitively references `@eslint/core`'s `Plugin` type.
 *
 * @public
 */
export interface FizzbinEslintPlugin {
  configFactory: typeof configFactory
  configs: typeof configs
  plugin: ESLint.Plugin
}

/** @public */
const fizzbin: FizzbinEslintPlugin = {
  configFactory,
  configs,
  plugin,
}

export default fizzbin
