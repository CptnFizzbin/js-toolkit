import type { ESLint } from "eslint"
import type { OxlintConfig } from "oxlint"

import { plugin } from "./plugin.ts"
import * as profiles from "./profiles.ts"
import type { RecommendedConfigOptions } from "./recommended.ts"
import { recommended } from "./recommended.ts"

export type { CodeStyleProfileOptions, EsmProfileOptions, FilenamesProfileOptions, TypescriptProfileOptions } from "./profiles.ts"
export { detectCodeStyle, detectEslintFormatter, detectModuleType, detectPathAliases, detectReact, detectTypescript } from "./profiles.ts"
export type { RecommendedConfigOptions }

/**
 * The default export: the plugin's Oxlint configs, each of which can be passed
 * in the `extends` array of an `oxlint.config.ts`, plus the `plugin` itself.
 *
 * @public
 */
export interface FizzbinOxlintPlugin {
  customize: (opts: RecommendedConfigOptions) => OxlintConfig

  configs: {
    /** Auto-configured set of profiles (`base`, `esm`, `imports`, plus `typescript`, `filenames`, `react`, `pathAliases` as detected from `package.json`). */
    recommended: OxlintConfig

    /** `@stylistic` formatting and import order, run inside Oxlint. Skip when using Prettier or the ESLint formatter. */
    codeStyle: OxlintConfig
    /** Ignores build output, enables the `correctness` category and baseline correctness rules. */
    base: OxlintConfig
    /** Restricts `__dirname`/`__filename` in ESM files. */
    esm: OxlintConfig
    /** camelCase file names for `.ts`/`.tsx` files. */
    filenames: OxlintConfig
    /** Browser globals and type-aware linting. */
    browser: OxlintConfig
    /** Import cycle detection and import hygiene. */
    imports: OxlintConfig
    /** Node.js globals. */
    node: OxlintConfig
    /** Import path alias enforcement; only include in projects that define aliases. */
    pathAliases: OxlintConfig
    /** React and React Hooks rules. */
    react: OxlintConfig
    /** TypeScript rules, type-aware rules and the `no-as-unknown-as` JS plugin rule. */
    typescript: OxlintConfig
  }

  /** The JS plugin, exposing the custom rules. */
  plugin: ESLint.Plugin
}

/** @public */
const fizzbin: FizzbinOxlintPlugin = {
  plugin,

  customize: (opts) => {
    return recommended.create(opts)
  },

  configs: {
    get recommended() {
      return recommended.create()
    },

    get base() {
      return profiles.base.create()
    },

    get browser() {
      return profiles.browser.create()
    },

    get codeStyle() {
      return profiles.codeStyle.create()
    },

    get esm() {
      return profiles.esm.create()
    },

    get filenames() {
      return profiles.filenames.create()
    },

    get imports() {
      return profiles.imports.create()
    },

    get node() {
      return profiles.node.create()
    },

    get pathAliases() {
      return profiles.pathAliases.create()
    },

    get react() {
      return profiles.react.create()
    },

    get typescript() {
      return profiles.typescript.create()
    },
  },
}

export default fizzbin
