import toolkit from "@cptn-fizzbin/eslint-plugin"
import { defineConfig } from "eslint/config"

export default defineConfig(
  ...toolkit.configs.recommended,
)
