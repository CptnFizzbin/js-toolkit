import type { Linter } from "eslint"

import toolkit from "@cptn-fizzbin/eslint-plugin"

const config: Linter.Config[] = [
  ...toolkit.recommended,
  ...toolkit.typescript,
  ...toolkit.imports,
  ...toolkit.codeStyle,
  // Packages are linted by their own eslint.config.ts
  { ignores: ["packages/**"] },
  {
    files: ["scripts/**/*.ts"],
    rules: {
      "no-console": "off",
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{js,ts}": "KEBAB_CASE",
        },
      ],
    },
  },
]

export default config
