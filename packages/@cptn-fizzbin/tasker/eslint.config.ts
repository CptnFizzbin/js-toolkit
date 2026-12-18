import fizzbin from "@cptn-fizzbin/eslint-plugin"

export default [
  ...fizzbin.recommended,
  ...fizzbin.typescript,
  ...fizzbin.imports,
  ...fizzbin.codeStyle,
]
