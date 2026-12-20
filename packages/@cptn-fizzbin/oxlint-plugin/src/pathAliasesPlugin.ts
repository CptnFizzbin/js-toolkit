import importAlias from "@dword-design/eslint-plugin-import-alias"
import type { ESLint } from "eslint"

/**
 * The `prefer-alias` rule of `@dword-design/eslint-plugin-import-alias`, exposed
 * as a plain plugin object so Oxlint can load it as a JS plugin (the upstream
 * package's default export is a config wrapper, not the plugin itself).
 * @public
 */
const pathAliasesPlugin = importAlias.configs.recommended.plugins["@dword-design/import-alias"] as ESLint.Plugin

export default pathAliasesPlugin
