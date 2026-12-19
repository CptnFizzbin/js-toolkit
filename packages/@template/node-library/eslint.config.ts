import toolkit from "@cptn-fizzbin/eslint-plugin"

export default [
  ...toolkit.recommended,
  ...toolkit.typescript,
  ...toolkit.imports,
  ...toolkit.pathAliases,
  ...toolkit.codeStyle,
]
