import toolkit from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...toolkit.configFactory({
    react: true,
  }),
]

export default config
