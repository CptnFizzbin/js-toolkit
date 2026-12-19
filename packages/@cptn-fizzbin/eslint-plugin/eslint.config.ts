import { defineConfig } from "eslint/config"

import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default defineConfig(
  ...fizzbin.configs.recommended,
)
