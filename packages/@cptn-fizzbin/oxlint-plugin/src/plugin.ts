import type { ESLint } from "eslint"

import { noAsUnknownAs } from "./rules/noAsUnknownAs.ts"

/**
 * The `@cptn-fizzbin` Oxlint JS plugin, exposing custom rules not covered by
 * Oxlint's built-in plugins. Rules use the ESLint-compatible rule API, which
 * Oxlint's JS plugin support runs as-is.
 * @public
 */
export const plugin: ESLint.Plugin = {
  meta: {
    name: "@cptn-fizzbin",
  },
  rules: {
    "no-as-unknown-as": noAsUnknownAs,
  },
}

export default plugin
