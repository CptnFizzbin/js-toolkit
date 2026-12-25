import fizzbin from "@cptn-fizzbin/oxlint-plugin"
import { defineConfig } from "oxlint"

export default defineConfig({
  extends: [fizzbin.configs.recommended],
  ignorePatterns: [".tmp/**"], // Test fixtures
})
