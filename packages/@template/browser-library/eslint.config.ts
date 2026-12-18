import toolkit from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...toolkit.configFactory(),
]

export default config
