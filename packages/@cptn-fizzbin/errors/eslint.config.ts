import fizzbin from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...fizzbin.configFactory(),
]

export default config
