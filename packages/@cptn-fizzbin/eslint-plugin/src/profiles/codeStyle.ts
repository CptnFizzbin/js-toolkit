import stylistic from "@stylistic/eslint-plugin"
import { defineConfig } from "eslint/config"
import packageJson from "eslint-plugin-package-json"
import { globSync } from "glob"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependency, readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Detects whether the project uses Prettier: `prettier` is declared as a
 * dependency, dev dependency, or peer dependency; a `"prettier"` field is set
 * in the nearest `package.json`; or a Prettier config file sits alongside it.
 */
export function detectPrettier(): boolean {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  if (found && (hasDependency(found.pkg, "prettier") || "prettier" in found.pkg)) {
    return true
  }

  const dir = found?.dir ?? cwd
  return globSync([".prettierrc*", "prettier.config.*"], { cwd: dir, dot: true, nodir: true }).length > 0
}

/**
 * A flat config that enforces consistent code style via `@stylistic/eslint-plugin`.
 * Applies an opinionated style preset (2-space indent, double quotes, no semicolons)
 * with additional overrides for operator line-breaking.
 * @internal
 */
export const codeStyle = createProfileFactory(() => {
  if (detectPrettier()) return [] // Disable styles when prettier is present

  return defineConfig(
    stylistic.configs.customize({
      indent: 2,
      quotes: "double",
      semi: false,
      jsx: true,
      arrowParens: true,
      braceStyle: "1tbs",
    }),
    {
      ...packageJson.configs.recommended,
      ...packageJson.configs.stylistic,
      files: ["package.json"],
    },
    {
      name: "cptn-fizzbin/codeStyle",
      rules: {
        "@stylistic/jsx-one-expression-per-line": "off",
        "@stylistic/operator-linebreak": [
          "error",
          "before",
          {
            overrides: {
              "=": "after",
              "+=": "after",
              "-=": "after",
              "*=": "after",
            },
          },
        ],
        "@stylistic/member-delimiter-style": [
          "error",
          {
            multiline: {
              delimiter: "none",
            },
          },
        ],
      },
    },
  )
})
