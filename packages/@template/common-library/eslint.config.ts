import toolkit from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...toolkit.recommended,
  ...toolkit.typescript,
  ...toolkit.imports,
  ...toolkit.pathAliases,
  ...toolkit.codeStyle,
]

export default config
