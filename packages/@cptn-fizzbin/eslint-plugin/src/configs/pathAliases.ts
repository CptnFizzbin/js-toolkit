import importAlias from "@dword-design/eslint-plugin-import-alias"
import type { ConfigObject } from "@eslint/core"

import { resolvePathAliases } from "#src/utils/projectDetection.ts"

/**
 * Builds a flat config that enforces import path aliases via `@dword-design/import-alias`.
 * Aliases are generated from `#`-prefixed `imports` in the nearest `package.json` and
 * `compilerOptions.paths` in `tsconfig.json`; `package.json` wins on conflicts.
 * @param cwd - Directory to start searching for `package.json` from.
 * @param warn - Warns when aliases are defined in both files. @defaultValue true
 * @internal
 */
export function createPathAliasesConfig(cwd: string = process.cwd(), warn = true): readonly ConfigObject[] {
  return [
    importAlias.configs.recommended,
    {
      rules: {
        "@dword-design/import-alias/prefer-alias": [
          "error",
          { alias: resolvePathAliases(cwd, { warn }) },
        ],
      },
    },
  ]
}

/**
 * A flat config that enforces import path aliases via `@dword-design/import-alias`,
 * with aliases generated from `package.json` `imports` and/or `tsconfig.json` `paths`
 * of the project at `process.cwd()` when this module is loaded.
 * Only include this config when the project defines path aliases.
 * @public
 */
export const pathAliases: readonly ConfigObject[] = createPathAliasesConfig(process.cwd(), false)
