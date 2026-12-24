import { defineConfig, globalIgnores } from "eslint/config"
import tseslint from "typescript-eslint"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependencyInAncestors } from "../utils/projectDetection.ts"
import { buildOutputIgnores } from "./base.ts"
import { codeStyle } from "./codeStyle.ts"
import { importsFormat } from "./imports.ts"

/**
 * Detects whether the project lints with Oxlint: `oxlint` is declared as a
 * dependency, dev dependency, or peer dependency in the nearest `package.json`
 * or any `package.json` above it (so a workspace-root dependency counts).
 * @public
 */
export function detectOxlint(): boolean {
  return hasDependencyInAncestors(process.cwd(), "oxlint")
}

/**
 * A flat config for the ESLint + Oxlint hybrid: ESLint is used purely as a
 * formatter, and Oxlint does all the linting. Contains no correctness rules;
 * only the stylistic formatting from `codeStyle` (skipped when Prettier is
 * detected) and import ordering/spacing, neither of which Oxlint can do. The
 * TypeScript parser is registered (without type information) so that
 * formatting rules can read `.ts`/`.tsx` files.
 * @internal
 */
export const format = createProfileFactory(() => defineConfig(
  globalIgnores(buildOutputIgnores),
  {
    name: "cptn-fizzbin/format",
    files: ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"],
    languageOptions: {
      parser: tseslint.parser,
    },
  },
  importsFormat.create(),
  codeStyle.create(),
))
