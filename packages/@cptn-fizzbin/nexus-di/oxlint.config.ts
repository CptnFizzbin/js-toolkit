import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [fizzbin.configs.recommended],
  overrides: [
    {
      files: ["**/*.test.*"],
      rules: {
        "no-console": "off",
        "max-classes-per-file": "off",
      },
    },
  ],
})
