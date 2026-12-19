import { existsSync } from "node:fs"
import { join } from "node:path"

import { defineConfig } from "eslint/config"
import tseslint from "typescript-eslint"

import { plugin } from "../plugin.ts"
import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependency, readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Detects whether the project uses TypeScript: either a `tsconfig.json` sits
 * alongside the nearest `package.json`, or `typescript` is declared as a
 * dependency, dev dependency, or peer dependency.
 */
function detectTypescript(): boolean {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  if (found && hasDependency(found.pkg, "typescript")) {
    return true
  }

  const dir = found?.dir ?? cwd
  return existsSync(join(dir, "tsconfig.json"))
}

const tsFileGlobs = [
  "**/*.ts",
  "**/*.tsx",
]

/**
 * A flat config that enables TypeScript-aware linting via `typescript-eslint`.
 * Includes the recommended rule set, the TypeScript parser, plugin registration,
 * and opinionated rules for type imports, exhaustive switches, and unused variables.
 * Spread this into your `eslint.config.ts` after the `recommended` config.
 * @internal
 */
export const typescript = createProfileFactory(() => {
  if (!detectTypescript()) return []

  return defineConfig(
    ...tseslint.configs.recommended.map((config) => ({
      ...config,
      files: tsFileGlobs,
    })),
    {
      files: tsFileGlobs,
      name: "cptn-fizzbin/typescript",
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
  )
})
