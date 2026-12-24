import type { OxlintConfig } from "oxlint"

import type { CodeStyleProfileOptions, EsmProfileOptions, FilenamesProfileOptions, TypescriptProfileOptions } from "./profiles.ts"
import { detectCodeStyle } from "./profiles.ts"
import * as profiles from "./profiles.ts"
import type { ProfileOptions } from "./utils/profileFactory.ts"
import { createProfileFactory } from "./utils/profileFactory.ts"

/**
 * Options for creating a customized setup. Each profile defaults to being
 * auto-detected from the nearest `package.json`; pass a boolean to force it on or off,
 * or an object to configure it.
 * @public
 */
export interface RecommendedConfigOptions {
  /** Include the `base` config. @defaultValue `true` */
  base?: ProfileOptions

  /** Include the `esm` config. @defaultValue `true` */
  esm?: ProfileOptions<EsmProfileOptions>

  /** Include the `typescript` config. @defaultValue `true` when `typescript` is a dependency or a `tsconfig.json` exists */
  typescript?: ProfileOptions<TypescriptProfileOptions>

  /** Include the `filenames` config. @defaultValue same as `typescript` */
  filenames?: ProfileOptions<FilenamesProfileOptions>

  /** Include the `imports` config. @defaultValue `true` */
  imports?: ProfileOptions

  /** Include the `react` config. @defaultValue `true` when `react` is a dependency */
  react?: ProfileOptions

  /**
   * Include the `codeStyle` config (`@stylistic` rules and import order, run inside Oxlint).
   * @defaultValue `true` unless Prettier or `@cptn-fizzbin/eslint-plugin` (which formats under the hybrid setup) is detected
   */
  codeStyle?: ProfileOptions<CodeStyleProfileOptions>

  /** Include the `pathAliases` config. @defaultValue `true` when `package.json` `imports` or `tsconfig.json` `paths` define aliases */
  pathAliases?: ProfileOptions
}

/**
 * Whether the `typescript` profile detected a TypeScript project, used to
 * default `filenames` to the same decision.
 */
function filenamesDefault(opts: RecommendedConfigOptions): ProfileOptions<FilenamesProfileOptions> {
  if (opts.filenames !== undefined) return opts.filenames
  return Object.keys(profiles.typescript.create(opts.typescript)).length > 0
}

export const recommended = createProfileFactory<RecommendedConfigOptions>((opts = {}): OxlintConfig => {
  return {
    extends: [
      profiles.base.create(opts.base),
      profiles.esm.create(opts.esm),
      profiles.typescript.create(opts.typescript),
      profiles.imports.create(opts.imports),
      profiles.filenames.create(filenamesDefault(opts)),
      profiles.react.create(opts.react),
      profiles.codeStyle.create(opts.codeStyle ?? detectCodeStyle()),
      profiles.pathAliases.create(opts.pathAliases),
    ],
  }
})
