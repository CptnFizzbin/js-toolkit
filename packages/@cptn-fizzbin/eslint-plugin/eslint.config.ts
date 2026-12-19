import type { Linter } from "eslint"

import fizzbin from "@cptn-fizzbin/eslint-plugin"

const config: Linter.Config[] = [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.pathAliases,
  ...fizzbin.codeStyle,
]

export default config
