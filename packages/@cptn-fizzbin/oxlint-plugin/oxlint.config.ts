import { defineConfig } from "oxlint"

import fizzbin from "@cptn-fizzbin/oxlint-plugin"

export default defineConfig({
  extends: [fizzbin.configs.recommended],
})
