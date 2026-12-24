import { createProfileFactory } from "../utils/profileFactory.ts"
import { resolvePathAliases } from "./pathAliases.lib.ts"

/**
 * Detects whether path aliases are configured for the project, via `#`-prefixed
 * `imports` in the nearest `package.json` or a non-empty `compilerOptions.paths`
 * in the sibling `tsconfig.json`.
 * @public
 */
export function detectPathAliases(opts: { warn?: boolean } = {}): boolean {
  return Object.keys(resolvePathAliases({ warn: opts.warn ?? true })).length > 0
}

/**
 * Profile factory for the `pathAliases` config, enforcing import path aliases via
 * `@dword-design/eslint-plugin-import-alias`, loaded as an Oxlint JS plugin.
 * Aliases are generated from `#`-prefixed `imports`
 * in the nearest `package.json` and `compilerOptions.paths` in `tsconfig.json`;
 * `package.json` wins on conflicts. Only include this profile when the project
 * defines path aliases.
 *
 * `warn` warns when aliases are defined in both files (default `false`).
 * @internal
 */
export const pathAliases = createProfileFactory((opts: { warn?: boolean } = {}) => {
  if (!detectPathAliases({ warn: false })) return {}

  return {
    jsPlugins: [
      {
        name: "@dword-design/import-alias",
        specifier: "@cptn-fizzbin/oxlint-plugin/path-aliases-plugin",
      },
    ],
    rules: {
      "@dword-design/import-alias/prefer-alias": [
        "error",
        { alias: resolvePathAliases(opts) },
      ],
    },
  }
})
