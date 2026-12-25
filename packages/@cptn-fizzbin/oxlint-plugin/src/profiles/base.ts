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
    // The `no-*` and `prefer-*` rules below are in `@eslint/js` or typescript-eslint
    // recommended but outside Oxlint's `correctness` category
    "no-case-declarations": "error",
    "no-console": "error",
    "no-empty": "error",
    "no-eval": "error",
    "no-fallthrough": "error",
    "no-inner-declarations": "error",
    "no-prototype-builtins": "error",
    "no-regex-spaces": "error",
    "no-shadow": "error",
    "no-unused-vars": "off",
    "no-var": "error",
    "prefer-const": "error",
    "unicode-bom": ["error", "never"],
  },
}))
