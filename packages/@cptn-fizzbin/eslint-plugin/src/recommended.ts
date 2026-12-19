import type { EsmProfileOptions, FilenamesProfileOptions } from "./profiles.ts"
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
  typescript?: ProfileOptions

  /** Include the `filenames` config. @defaultValue same as `typescript` */
  filenames?: ProfileOptions<FilenamesProfileOptions>

  /** Include the `imports` config. @defaultValue `true` */
  imports?: ProfileOptions

  /** Include the `react` config. @defaultValue `true` when `react` is a dependency */
  react?: ProfileOptions

  /** Include the `codeStyle` config. @defaultValue `true` unless Prettier is detected */
  codeStyle?: ProfileOptions

  /** Include the `pathAliases` config. @defaultValue `true` when `package.json` `imports` or `tsconfig.json` `paths` define aliases */
  pathAliases?: ProfileOptions
}

export const recommended = createProfileFactory<RecommendedConfigOptions>((opts = {}) => {
  return [
    ...profiles.base.create(opts.base),
    ...profiles.esm.create(opts.esm),
    ...profiles.typescript.create(opts.typescript),
    ...profiles.imports.create(opts.imports),
    ...profiles.filenames.create(opts.filenames),
    ...profiles.react.create(opts.react),
    ...profiles.codeStyle.create(opts.codeStyle),
    ...profiles.pathAliases.create(opts.pathAliases),
  ]
})
