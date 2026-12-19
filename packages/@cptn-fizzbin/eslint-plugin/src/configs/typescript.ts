import type { ConfigObject } from "@eslint/core"
import tseslint from "typescript-eslint"

import { plugin } from "#src/plugin.ts"

const tsFileGlobs = [
  "**/*.ts",
  "**/*.tsx",
]

/**
 * A flat config that enables TypeScript-aware linting via `typescript-eslint`.
 * Includes the recommended rule set, the TypeScript parser, plugin registration,
 * and opinionated rules for type imports, exhaustive switches, and unused variables.
 * Spread this into your `eslint.config.ts` after the `recommended` config.
 * @public
 */
export const typescript: readonly ConfigObject[] = [
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: tsFileGlobs,
  })),
  {
    files: tsFileGlobs,
    name: "@cptn-fizzbin/eslint-plugin/typescript",
    plugins: {
      "@cptn-fizzbin": plugin,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          ignoreRestSiblings: true,
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        {
          allowDefaultCaseForExhaustiveSwitch: true,
          considerDefaultExhaustiveForUnions: true,
          requireDefaultForNonUnion: true,
        },
      ],
      "@cptn-fizzbin/no-as-unknown-as": "error",
      // TypeScript's own overload checking supersedes this rule
      "no-redeclare": "off",
      // @typescript-eslint/switch-exhaustiveness-check handles this more precisely
      "default-case": "off",
    },
  },
]
