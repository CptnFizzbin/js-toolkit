import type { ESLint } from "eslint"

import { noAsUnknownAs } from "./rules/noAsUnknownAs.ts"

/**
 * The `@cptn-fizzbin` ESLint plugin, exposing custom rules not covered by
 * `typescript-eslint` or other third-party plugins.
 * @public
 */
export const plugin: ESLint.Plugin = {
  rules: {
    "no-as-unknown-as": noAsUnknownAs,
  },
}
