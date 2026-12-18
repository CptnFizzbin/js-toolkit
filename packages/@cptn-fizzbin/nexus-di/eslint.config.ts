import fizzbin from "@cptn-fizzbin/eslint-plugin"
import type { Linter } from "eslint"

const config: Linter.Config[] = [
  ...fizzbin.configFactory({
    pathAliases: true,
  }),
  {
    files: ["**/*.test.*"],
    rules: {
      "no-console": "off",
      "max-classes-per-file": "off",
    },
  },
]

export default config
