import { defineConfig, globalIgnores } from "eslint/config"

import toolkit from "@cptn-fizzbin/eslint-plugin"

export default defineConfig(
  globalIgnores([
    "packages/**", // Packages are linted by their own eslint.config.ts
    "build/**", // Generated documentation site
  ]),
  ...toolkit.configs.recommended,
  ...toolkit.configs.node,
  {
    files: ["scripts/**"],
    rules: {
      "no-console": "off",
      "n/no-process-exit": "off",
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{js,ts}": "KEBAB_CASE",
        },
      ],
    },
  },
)
