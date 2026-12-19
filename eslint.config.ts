import toolkit from "@cptn-fizzbin/eslint-plugin"
import { defineConfig } from "eslint/config"

export default defineConfig(
  ...toolkit.configs.recommended,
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
)
