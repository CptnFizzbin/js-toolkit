import { defineConfig } from "eslint/config"
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript"
import { importX } from "eslint-plugin-import-x"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { resolvePathAliases } from "./pathAliases.lib.ts"

/** Escapes a string for literal use inside a regular expression. */
function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

/**
 * Profile factory for the `imports` config: `eslint-plugin-import-x` (with the
 * TypeScript resolver) for import ordering, cycle detection and import hygiene.
 * The `#`-prefixed `imports` aliases of the nearest `package.json` (and
 * `tsconfig.json` `paths`) are treated as internal modules.
 * `cwd` is the directory to start searching for `package.json` from.
 * @internal
 */
export const imports = createProfileFactory(() => {
  const prefixes = Object.keys(resolvePathAliases({ warn: false }))
  const internalRegex = prefixes.length > 0
    ? `^(${prefixes.map((prefix) => escapeRegExp(prefix)).join("|")})(/|$)`
    : undefined

  return defineConfig(
    importX.flatConfigs.recommended,
    importX.flatConfigs.typescript,
    {
      name: "cptn-fizzbin/imports",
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
  )
})
