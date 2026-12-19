import { defineConfig } from "eslint/config"
import globals from "globals"

import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * A flat config that sets browser globals and enables type-aware linting via
 * `parserOptions.projectService`. Apply this to source files that run in a browser context.
 * @internal
 */
export const browser = createProfileFactory(() => defineConfig(
  {
    name: "cptn-fizzbin/browser",
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
      },
    },
  },
))
