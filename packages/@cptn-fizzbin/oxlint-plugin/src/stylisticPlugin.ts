import stylistic from "@stylistic/eslint-plugin"
import type { ESLint } from "eslint"

/**
 * `@stylistic/eslint-plugin` re-exported so Oxlint can load it as a JS plugin
 * from a stable specifier (`@cptn-fizzbin/oxlint-plugin/stylistic-plugin`),
 * independent of where the package manager hoists the dependency.
 * @public
 */
const stylisticPlugin = stylistic as ESLint.Plugin

export default stylisticPlugin
