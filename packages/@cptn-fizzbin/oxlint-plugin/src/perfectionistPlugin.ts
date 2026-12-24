import type { ESLint } from "eslint"
import perfectionist from "eslint-plugin-perfectionist"

/**
 * `eslint-plugin-perfectionist` re-exported so Oxlint can load it as a JS plugin
 * from a stable specifier (`@cptn-fizzbin/oxlint-plugin/perfectionist-plugin`).
 * @public
 */
const perfectionistPlugin = perfectionist as ESLint.Plugin

export default perfectionistPlugin
