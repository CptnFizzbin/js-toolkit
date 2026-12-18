import type { ConfigObject } from "@eslint/core"
import stylistic from "@stylistic/eslint-plugin"
import packageJson from "eslint-plugin-package-json"

/**
 * A flat config that enforces consistent code style via `@stylistic/eslint-plugin`.
 * Applies an opinionated style preset (2-space indent, double quotes, no semicolons)
 * with additional overrides for operator line-breaking.
 * Spread this into your `eslint.config.ts` as the last config in the chain.
 * @public
 */
export const codestyle: readonly ConfigObject[] = [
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
    name: "@cptn-fizzbin/eslint-plugin/codestyle",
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
]
