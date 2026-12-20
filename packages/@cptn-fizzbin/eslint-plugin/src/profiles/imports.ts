import { defineConfig } from "eslint/config"
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript"
import { importX } from "eslint-plugin-import-x"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { resolvePathAliases } from "./pathAliases.lib.ts"

/** Escapes a string for literal use inside a regular expression. */
function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

/** `import-x` settings: the TypeScript resolver, plus `#`-prefixed aliases as internal modules. */
function createImportSettings(prefixes: string[]) {
  const internalRegex = prefixes.length > 0
    ? `^(${prefixes.map((prefix) => escapeRegExp(prefix)).join("|")})(/|$)`
    : undefined

  return {
    "import-x/resolver-next": [createTypeScriptImportResolver()],
    ...(internalRegex && { "import-x/internal-regex": internalRegex }),
  }
}

/** The `import-x/order` rule configuration shared by `imports` and `importsFormat`. */
function createImportOrderRule(prefixes: string[]): ["error", Record<string, unknown>] {
  return [
    "error",
    {
      "pathGroups": prefixes.map((prefix) => ({
        pattern: `${prefix}{,/**}`,
        group: "internal",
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
  ]
}

/**
 * Profile factory for the formatting-only subset of `imports`: import ordering
 * and spacing (`import-x/order`, `first`, `newline-after-import`). Used by the
 * `format` profile when Oxlint covers the rest of the import rules.
 * @internal
 */
export const importsFormat = createProfileFactory(() => {
  const prefixes = Object.keys(resolvePathAliases({ warn: false }))

  return defineConfig({
    name: "cptn-fizzbin/imports-format",
    plugins: { "import-x": importX },
    settings: createImportSettings(prefixes),
    rules: {
      "import-x/first": "error",
      "import-x/newline-after-import": "error",
      "import-x/order": createImportOrderRule(prefixes),
    },
  })
})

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

  return defineConfig(
    importX.flatConfigs.recommended,
    importX.flatConfigs.typescript,
    {
      name: "cptn-fizzbin/imports",
      settings: createImportSettings(prefixes),
      rules: {
        "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
        "import-x/default": "off",
        "import-x/extensions": ["error", "ignorePackages", { fix: true }],
        "import-x/first": "error",
        "import-x/newline-after-import": "error",
        "import-x/no-cycle": "error",
        "import-x/no-duplicates": "error",
        "import-x/no-named-as-default-member": "off",
        "import-x/order": createImportOrderRule(prefixes),
      },
    },
  )
})
