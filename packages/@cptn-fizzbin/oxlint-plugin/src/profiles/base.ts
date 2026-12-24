import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * A config that ignores build output, enables Oxlint's `correctness` category
 * (the counterpart of `@eslint/js` recommended), and adds a curated set of
 * baseline correctness rules.
 * @internal
 */
export const base = createProfileFactory(() => ({
  ignorePatterns: [
    "**/dist/**",
    "**/types/**",
    "**/node_modules/**",
  ],
  categories: {
    correctness: "error",
  },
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
}))
