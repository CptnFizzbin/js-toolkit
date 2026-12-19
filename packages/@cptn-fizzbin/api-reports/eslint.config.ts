import fizzbin from "@cptn-fizzbin/eslint-plugin"
import json from "@eslint/json"
import type { Linter } from "eslint"
import { defineConfig } from "eslint/config"

// The toolkit presets target JS/TS; keep them off the JSON files
const scripts = (configs: readonly Linter.Config[]): Linter.Config[] =>
  configs.map((config) =>
    // Leave global-ignore entries untouched so they stay global
    Object.keys(config).every((key) => key === "ignores" || key === "name")
      ? config
      : { ...config, files: config.files ?? ["**/*.{js,mjs,cjs,ts,mts,cts}"] })

export default defineConfig(
  ...scripts(fizzbin.configs.recommended),
  {
    files: ["**/*.json"],
    ...json.configs.recommended,
    language: "json/jsonc",
    languageOptions: {
      allowTrailingCommas: true,
    },
  },
)
