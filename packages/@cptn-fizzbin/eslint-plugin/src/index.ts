import type { ConfigObject } from "@eslint/core"
import type { ESLint } from "eslint"

import { browser } from "./configs/browser.ts"
import { codeStyle } from "./configs/codeStyle.ts"
import { imports } from "./configs/imports.ts"
import { node } from "./configs/node.ts"
import { pathAliases } from "./configs/pathAliases.ts"
import { react } from "./configs/react.ts"
import { recommended } from "./configs/recommended.ts"
import { typescript } from "./configs/typescript.ts"
import { plugin } from "./plugin.ts"

export { createRecommendedConfig } from "./configs/recommended.ts"
export {
  detectModuleType,
  detectPathAliases,
  detectPrettier,
  detectReact,
  detectTypescript,
  type ModuleType,
} from "./utils/projectDetection.ts"

export {
  browser,
  codeStyle,
  imports,
  node,
  pathAliases,
  plugin,
  react,
  recommended,
  typescript,
}

/**
 * The default export: the plugin's flat configs, each of which can be spread
 * into an `eslint.config.ts`, plus the `plugin` itself.
 *
 * Explicitly typed so the declaration emitter doesn't need to infer (and inline)
 * the `plugin` shape, which transitively references `@eslint/core`'s `Plugin` type.
 *
 * @public
 */
export interface FizzbinEslintPlugin {
  /** Browser globals and type-aware linting. */
  browser: readonly ConfigObject[]
  /** Opinionated formatting via `@stylistic/eslint-plugin` (skip when using Prettier). */
  codeStyle: readonly ConfigObject[]
  /** Import ordering, cycle detection and import hygiene. */
  imports: readonly ConfigObject[]
  /** Node.js globals. */
  node: readonly ConfigObject[]
  /** Import path alias enforcement; only include in projects that define aliases. */
  pathAliases: readonly ConfigObject[]
  /** The plugin, exposing the custom rules. */
  plugin: ESLint.Plugin
  /** React and React Hooks rules. */
  react: readonly ConfigObject[]
  /** `@eslint/js` recommended plus baseline correctness rules and filename conventions. */
  recommended: readonly ConfigObject[]
  /** TypeScript parser, `typescript-eslint` recommended rules and opinionated TS rules. */
  typescript: readonly ConfigObject[]
}

/** @public */
const fizzbin: FizzbinEslintPlugin = {
  browser,
  codeStyle,
  imports,
  node,
  pathAliases,
  plugin,
  react,
  recommended,
  typescript,
}

export default fizzbin
