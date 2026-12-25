import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  ignorePatterns: [
    "packages/**", // Packages are linted by their own oxlint.config.ts
  ],
  extends: [fizzbin.configs.recommended, fizzbin.configs.node],
  overrides: [
    {
      files: ["scripts/**"],
      plugins: ["unicorn"],
      rules: {
        "no-console": "off",
        "unicorn/filename-case": ["error", { case: "kebabCase" }],
      },
    },
  ],
})
