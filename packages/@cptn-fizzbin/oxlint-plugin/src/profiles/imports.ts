import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * Profile factory for the `imports` config: Oxlint's built-in `import` plugin
 * for cycle detection and import hygiene. Oxlint resolves modules (including
 * `tsconfig.json` `paths`) natively, so no resolver setup is needed.
 *
 * Import *ordering* (`import-x/order` in the ESLint plugin) has no Oxlint
 * counterpart; use the formatter's import sorting (`oxfmt`) instead.
 * @internal
 */
export const imports = createProfileFactory(() => ({
  plugins: ["import"],
  rules: {
    "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
    "import/default": "off",
    "import/export": "error",
    "import/extensions": ["error", "ignorePackages"],
    "import/first": "error",
    "import/namespace": "error",
    "import/newline-after-import": "error",
    "import/no-cycle": "error",
    "import/no-duplicates": "error",
    "import/no-named-as-default": "error",
    "import/no-named-as-default-member": "off",
  },
}))
