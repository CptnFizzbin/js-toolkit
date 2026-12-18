import json from "@eslint/json"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  {
    files: ["**/*.json"],
    ...json.configs.recommended,
    language: "json/jsonc",
    languageOptions: {
      allowTrailingCommas: true,
    },
  },
]

export default config
