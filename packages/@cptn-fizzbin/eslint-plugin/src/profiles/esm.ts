import { defineConfig } from "eslint/config"

import { createProfileFactory } from "../utils/profileFactory.ts"
import type { ModuleType } from "../utils/projectDetection.ts"
import { readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Determines whether the nearest `package.json` (searched upward from `cwd`)
 * declares `"type": "module"`. Falls back to `"commonjs"` when the field is
 * absent, unreadable, or no `package.json` is found, matching Node's own default.
 */
function detectModuleType(): ModuleType {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  return found?.pkg.type === "module" ? "module" : "commonjs"
}

/**
 * File patterns that are ESM in this package, based on the package's type field.
 */
function esmFilePattern(moduleType: ModuleType): string {
  return moduleType === "module"
    ? "**/*.{js,jsx,mjs,ts,tsx,mts}"
    : "**/*.{mjs,mts}"
}

/** @public */
export interface EsmProfileOptions {
  /**
   * Module type used by the `esm` profile.
   * @defaultValue detected from `package.json` `"type"`
   **/
  moduleType?: ModuleType
}

/**
 * Profile factory for the `esm` config, restricting `__dirname`/`__filename` in
 * files that actually run as ESM. `moduleType` defaults to the nearest
 * `package.json`'s `"type"` field, so CommonJS projects are unaffected, while
 * `.mjs`/`.mts` files are always covered since those are ESM regardless of the
 * declared type.
 * @internal
 */
export const esm = createProfileFactory<EsmProfileOptions>((opts = {}) => {
  const moduleType = opts.moduleType ?? detectModuleType()

  return defineConfig(
    {
      name: "cptn-fizzbin/esm",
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
  )
})
