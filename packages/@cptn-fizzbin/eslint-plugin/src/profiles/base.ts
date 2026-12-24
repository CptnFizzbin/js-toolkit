import js from "@eslint/js"
import { defineConfig, globalIgnores } from "eslint/config"

import { createProfileFactory } from "../utils/profileFactory.ts"

/** Build output that is never linted or formatted. */
export const buildOutputIgnores: string[] = [
  "**/dist/**",
  "**/types/**",
  "**/node_modules/**",
]

/**
 * A flat config that ignores build output, applies the standard `@eslint/js`
 * recommended rule set, and adds a curated set of baseline correctness rules.
 * @internal
 */
export const base = createProfileFactory(() => defineConfig(
  globalIgnores(buildOutputIgnores),
  js.configs.recommended,
  {
    name: "cptn-fizzbin/base",
    rules: {
      "default-case": "error",
      "default-case-last": "error",
      "eqeqeq": ["error", "always"],
      "max-classes-per-file": ["error", 1],
      "max-depth": ["error", 4],
      "no-console": "error",
      "no-eval": "error",
      "no-inner-declarations": "error",
      "no-shadow": "error",
      "no-unused-vars": "off",
      "unicode-bom": ["error", "never"],
    },
  },
))
