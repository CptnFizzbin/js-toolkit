import type { Linter } from "eslint"
import packageJson from "eslint-plugin-package-json"

/**
 * ESLint flat config for `package.json` files (`eslint-plugin-package-json`'s `recommended` and `stylistic` rules).
 * Oxlint only lints JavaScript and TypeScript, so this one runs in ESLint:
 * export it from `eslint.config.ts` and run `eslint package.json`.
 * @public
 */
const packageJsonConfig: Linter.Config[] = [
  packageJson.configs.recommended as Linter.Config,
  packageJson.configs.stylistic as Linter.Config,
]

export default packageJsonConfig
