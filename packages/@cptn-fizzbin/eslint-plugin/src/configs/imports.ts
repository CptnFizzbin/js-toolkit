import type { ConfigObject } from "@eslint/core"
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript"
import { importX } from "eslint-plugin-import-x"

/**
 * A flat config for import linting and file naming conventions.
 * Enables `eslint-plugin-import-x` (with TypeScript resolver) and
 * `eslint-plugin-check-file` filename naming rules.
 * Spread this into your `eslint.config.ts` alongside `recommended` and `typescript`.
 * @public
 */
export const imports: readonly ConfigObject[] = [
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,
  {
    name: "@cptn-fizzbin/eslint-plugin/imports",
    settings: {
      "import-x/resolver-next": [createTypeScriptImportResolver()],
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
          "pathGroups": [
            {
              pattern: "(#/**|#*/**)",
              group: "internal",
            },
          ],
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
