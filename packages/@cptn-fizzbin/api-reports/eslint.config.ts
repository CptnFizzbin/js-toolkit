import fizzbin from "@cptn-fizzbin/eslint-plugin"
import json from "@eslint/json"
import type { Linter } from "eslint"

// The toolkit presets target JS/TS; keep them off the JSON files
const scripts = (configs: readonly Linter.Config[]): Linter.Config[] =>
  configs.map((config) =>
    // Leave global-ignore entries untouched so they stay global
    Object.keys(config).every((key) => key === "ignores" || key === "name")
      ? config
      : { ...config, files: config.files ?? ["**/*.{js,mjs,cjs,ts,mts,cts}"] })

const config: Linter.Config[] = [
  ...scripts(fizzbin.recommended as Linter.Config[]),
  ...scripts(fizzbin.typescript as Linter.Config[]),
  ...scripts(fizzbin.imports as Linter.Config[]),
  ...scripts(fizzbin.codeStyle as Linter.Config[]),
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
