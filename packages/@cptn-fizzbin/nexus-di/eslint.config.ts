import fizzbin from "@cptn-fizzbin/eslint-plugin"
import { defineConfig } from "eslint/config"

export default defineConfig(
  ...fizzbin.configs.recommended,
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
)
