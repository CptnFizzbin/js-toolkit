import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * A config that sets browser globals and enables type-aware linting (which
 * requires `oxlint-tsgolint`). Apply this to source files that run in a browser
 * context, e.g. by nesting it in an `overrides` entry.
 * @internal
 */
export const browser = createProfileFactory(() => ({
  env: {
    browser: true,
  },
  options: {
    typeAware: true,
  },
}))
