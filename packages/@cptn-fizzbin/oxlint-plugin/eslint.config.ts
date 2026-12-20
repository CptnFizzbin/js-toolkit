import fizzbin from "@cptn-fizzbin/eslint-plugin"
import { defineConfig, globalIgnores } from "eslint/config"

export default defineConfig(
  globalIgnores([".tmp/**"]), // Test fixtures
  ...fizzbin.configs.recommended,
)
