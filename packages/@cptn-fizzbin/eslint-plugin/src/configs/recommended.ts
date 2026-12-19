import type { ConfigObject, Plugin } from "@eslint/core"
import js from "@eslint/js"
import checkFile from "eslint-plugin-check-file"

import type { ModuleType } from "#src/utils/projectDetection.ts"
import { detectModuleType } from "#src/utils/projectDetection.ts"

/**
 * File pattern that are ESM in this package, based on the package's type field
 */
function esmFilePattern(moduleType: ModuleType): string {
  return moduleType === "module"
    ? "**/*.{js,jsx,mjs,ts,tsx,mts}"
    : "**/*.{mjs,mts}"
}

/**
 * Builds the `recommended` config array, scoping the `__dirname`/`__filename`
 * restriction to files that actually run as ESM. `moduleType` defaults to
 * auto-detecting the nearest `package.json`'s `"type"` field, so CommonJS
 * projects (or packages without `"type": "module"`) are unaffected, while
 * `.mjs`/`.mts` files are always covered since those are ESM regardless of
 * the package's declared type.
 * @public
 */
export function createRecommendedConfig(moduleType: ModuleType = detectModuleType()): readonly ConfigObject[] {
  return [
    {
      ignores: [
        "**/dist/**",
        "**/types/**",
        "**/node_modules/**",
      ],
    },
    js.configs.recommended,
    {
      name: "@cptn-fizzbin/eslint-plugin/recommended",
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
    {
      name: "@cptn-fizzbin/eslint-plugin/recommended/filenames",
      files: ["**/*.{ts,tsx}"],
      plugins: { "check-file": checkFile as Plugin },
      rules: {
        "check-file/filename-naming-convention": [
          "error",
          { "**/*.{ts,tsx}": "CAMEL_CASE" },
          { ignoreMiddleExtensions: true },
        ],
      },
    },
    {
      name: "@cptn-fizzbin/eslint-plugin/recommended/esm-globals",
      files: [esmFilePattern(moduleType)],
      rules: {
        "no-restricted-globals": [
          "error",
          {
            name: "__dirname",
            message: "__dirname is not available in ESM modules. Use `import.meta.dirname` instead.",
          },
          {
            name: "__filename",
            message: "__filename is not available in ESM modules. Use `import.meta.filename` instead.",
          },
        ],
      },
    },
  ]
}

/**
 * A flat config that applies the standard `@eslint/js` recommended rule set
 * plus a curated set of baseline correctness rules. Auto-detects the current
 * package's module type to decide whether `__dirname`/`__filename` should be
 * restricted. Spread this into your `eslint.config.ts` as the first config in
 * the chain, or use {@link createRecommendedConfig} to override detection.
 * @public
 */
export const recommended: readonly ConfigObject[] = createRecommendedConfig()
