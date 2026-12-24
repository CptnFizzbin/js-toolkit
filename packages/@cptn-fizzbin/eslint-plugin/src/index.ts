import type { ConfigObject } from "@eslint/core"
import type { ESLint } from "eslint"

import { plugin } from "./plugin.ts"
import * as profiles from "./profiles.ts"
import type { RecommendedConfigOptions } from "./recommended.ts"
import { recommended } from "./recommended.ts"

export type { RecommendedConfigOptions }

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
  customize: (opts: RecommendedConfigOptions) => readonly ConfigObject[]

  configs: {
    /** Auto-configured list of profiles (`base`, `esm`, plus `typescript`, `filenames`, `react`, `codeStyle`, `pathAliases` as detected from `package.json`). */
    recommended: readonly ConfigObject[]

    /** Ignores build output, `@eslint/js` recommended and baseline correctness rules. */
    base: readonly ConfigObject[]
    /** Restricts `__dirname`/`__filename` in ESM files. */
    esm: readonly ConfigObject[]
    /** camelCase file names for `.ts`/`.tsx` files. */
    filenames: readonly ConfigObject[]
    /** Browser globals and type-aware linting. */
    browser: readonly ConfigObject[]
    /** Formatting only (`codeStyle` + import ordering), for projects that lint with Oxlint. What `recommended` becomes when `oxlint` is a dependency. */
    format: readonly ConfigObject[]
    /** Opinionated formatting via `@stylistic/eslint-plugin` (skip when using Prettier). */
    codeStyle: readonly ConfigObject[]
    /** Import ordering, cycle detection and import hygiene. */
    imports: readonly ConfigObject[]
    /** Node.js globals. */
    node: readonly ConfigObject[]
    /** Import path alias enforcement; only include in projects that define aliases. */
    pathAliases: readonly ConfigObject[]
    /** React and React Hooks rules. */
    react: readonly ConfigObject[]
    /** TypeScript parser, `typescript-eslint` recommended rules and opinionated TS rules. */
    typescript: readonly ConfigObject[]
  }

  /** The plugin, exposing the custom rules. */
  plugin: ESLint.Plugin
}

/** @public */
const fizzbin: FizzbinEslintPlugin = {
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

    get format() {
      return profiles.format.create()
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
