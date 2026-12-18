import type { Config } from "eslint/config"
import { defineConfig } from "eslint/config"

import { codestyle } from "./configs/codestyle.ts"
import { imports } from "./configs/imports.ts"
import { pathAliases } from "./configs/pathAliases.ts"
import { react } from "./configs/react.ts"
import { createRecommendedConfig } from "./configs/recommended.ts"
import { typescript } from "./configs/typescript.ts"
import type { ModuleType } from "./utils/projectDetection.ts"
import { detectPathAliases, detectPrettier, detectReact, detectTypescript } from "./utils/projectDetection.ts"

/**
 * Options for configFactory. All flags default as documented.
 * @public
 */
export interface ConfigFactoryOptions {
  /** Applies base JS recommended rules and core correctness rules. @defaultValue true */
  recommend?: boolean
  /** Applies TypeScript parser, plugin, and type-aware rules.
   *  Auto-detected from a `tsconfig.json` next to the nearest `package.json`,
   *  or a `typescript` dependency, when omitted.
   *  @defaultValue auto-detected */
  typescript?: boolean
  /** Applies import ordering, cycle detection, and filename convention rules. @defaultValue true */
  imports?: boolean
  /** Applies path alias enforcement via `@dword-design/import-alias`.
   *  Auto-detected from `#`-prefixed `imports` in the nearest `package.json`
   *  and/or a non-empty `tsconfig.json` `compilerOptions.paths` next to it.
   *  Aliases are generated from both sources (`package.json` wins on
   *  conflicts, with a warning if both are present); the rule is disabled
   *  unless aliases are actually configured.
   *  @defaultValue auto-detected */
  pathAliases?: boolean
  /** Applies opinionated stylistic formatting rules.
   *  Auto-disabled when Prettier is detected (a `prettier` dependency, a
   *  `"prettier"` field in `package.json`, or a Prettier config file next to
   *  the nearest `package.json`) to avoid conflicting with Prettier's formatting.
   *  @defaultValue auto-detected */
  codestyle?: boolean
  /** Applies React and React Hooks linting rules.
   *  Auto-detected from a `react` dependency in the nearest `package.json`.
   *  @defaultValue auto-detected */
  react?: boolean
  /** Overrides the module type used to decide whether `__dirname`/`__filename`
   *  should be restricted (they're invalid in ESM). Auto-detected from the
   *  nearest `package.json`'s `"type"` field when omitted.
   *  @defaultValue auto-detected */
  moduleType?: ModuleType
}

/**
 * Builds a composed ESLint flat config array using default and auto-detected feature flags.
 * @param additional - Config objects appended after the generated configs, for
 * project-specific overrides.
 * @public
 */
export function configFactory(additional?: Config[]): Config[]

/**
 * Builds a composed ESLint flat config array from a set of feature flags.
 * @param options - Flags controlling which configs are included. Unspecified
 * flags fall back to their documented defaults or auto-detection.
 * @param additional - Config objects appended after the generated configs, for
 * project-specific overrides.
 * @public
 */
export function configFactory(options: ConfigFactoryOptions, additional?: Config[]): Config[]

/** @internal */
export function configFactory(
  optionsOrAdditional?: ConfigFactoryOptions | Config[],
  additional: Config[] = [],
): Config[] {
  let options: ConfigFactoryOptions = {}

  if (Array.isArray(optionsOrAdditional)) {
    additional = optionsOrAdditional
  } else {
    options = optionsOrAdditional ?? {}
  }

  const {
    recommend: enableRecommended = true,
    typescript: enableTypescript = detectTypescript(),
    imports: enableImports = true,
    pathAliases: enablePathAliases = detectPathAliases(),
    codestyle: enableCodestyle = !detectPrettier(),
    react: enableReact = detectReact(),
    moduleType,
  } = options

  return defineConfig([
    ...(enableRecommended ? createRecommendedConfig(moduleType) : []),
    ...(enableTypescript ? typescript : []),
    ...(enableImports ? imports : []),
    ...(enablePathAliases ? pathAliases : []),
    ...(enableCodestyle ? codestyle : []),
    ...(enableReact ? react : []),
    ...additional,
  ])
}
