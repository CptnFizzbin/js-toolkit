import type { ConfigObject } from "@eslint/core"
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript"
import { importX } from "eslint-plugin-import-x"

import { resolvePathAliases } from "#src/utils/projectDetection.ts"

/** Escapes a string for literal use inside a regular expression. */
function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

/**
 * Builds the `imports` config, treating the `#`-prefixed `imports` aliases of the
 * nearest `package.json` (and `tsconfig.json` `paths`) as internal modules:
 * they are classified as `internal` by `import-x` and ordered with that group.
 * @param cwd - Directory to start searching for `package.json` from.
 * @internal
 */
export function createImportsConfig(cwd: string = process.cwd()): readonly ConfigObject[] {
  const prefixes = Object.keys(resolvePathAliases(cwd, { warn: false }))
  const internalRegex = prefixes.length > 0
    ? `^(${prefixes.map((prefix) => escapeRegExp(prefix)).join("|")})(/|$)`
    : undefined

  return [
    importX.flatConfigs.recommended,
    importX.flatConfigs.typescript,
    {
      name: "@cptn-fizzbin/eslint-plugin/imports",
      settings: {
        "import-x/resolver-next": [createTypeScriptImportResolver()],
        ...(internalRegex && { "import-x/internal-regex": internalRegex }),
      },
      rules: {
        "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
        "import-x/default": "off",
        "import-x/extensions": ["error", "ignorePackages", { fix: true }],
        "import-x/first": "error",
        "import-x/newline-after-import": "error",
        "import-x/no-cycle": "error",
        "import-x/no-duplicates": "error",
        "import-x/no-named-as-default-member": "off",
        "import-x/order": [
          "error",
          {
            "pathGroups": prefixes.map((prefix) => ({
              pattern: `${prefix}{,/**}`,
              group: "internal" as const,
            })),
            "groups": [
              "builtin",
              "external",
              "internal",
              ["parent", "sibling"],
              "index",
            ],
            "newlines-between": "always",
            "distinctGroup": true,
            "alphabetize": {
              order: "asc",
              orderImportKind: "asc",
            },
          },
        ],
      },
    },
  ]
}

/**
 * A flat config for import linting and file naming conventions.
 * Enables `eslint-plugin-import-x` (with TypeScript resolver) and
 * `eslint-plugin-check-file` filename naming rules. Path aliases (`#`-prefixed
 * `imports` in `package.json`) of the project at `process.cwd()` are treated as
 * internal imports when this module is loaded.
 * Spread this into your `eslint.config.ts` alongside `recommended` and `typescript`.
 * @public
 */
export const imports: readonly ConfigObject[] = createImportsConfig(process.cwd())
