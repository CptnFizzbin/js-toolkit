import type { ConfigObject } from "@eslint/core"
import globals from "globals"

/**
 * A flat config that sets browser globals and enables type-aware linting via
 * `parserOptions.projectService`. Apply this to source files that run in a browser context.
 * @public
 */
export const browser: readonly ConfigObject[] = [
  {
    name: "@cptn-fizzbin/eslint-plugin/browser",
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
      },
    },
  },
]
