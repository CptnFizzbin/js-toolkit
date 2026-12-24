import { existsSync } from "node:fs"
import { join } from "node:path"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { hasDependency, readNearestPackageJson } from "../utils/projectDetection.ts"

/**
 * Detects whether the project uses TypeScript: either a `tsconfig.json` sits
 * alongside the nearest `package.json`, or `typescript` is declared as a
 * dependency, dev dependency, or peer dependency.
 * @public
 */
export function detectTypescript(): boolean {
  const cwd = process.cwd()

  const found = readNearestPackageJson(cwd)
  if (found && hasDependency(found.pkg, "typescript")) {
    return true
  }

  const dir = found?.dir ?? cwd
  return existsSync(join(dir, "tsconfig.json"))
}

/**
 * Type-aware rules in Oxlint's `correctness` category that typescript-eslint's
 * `recommended` (what the ESLint plugin enables) leaves off. Turned off so both
 * plugins report the same things.
 */
const typeCheckedOnlyRules = [
  "await-thenable",
  "no-array-delete",
  "no-base-to-string",
  "no-duplicate-type-constituents",
  "no-floating-promises",
  "no-for-in-array",
  "no-implied-eval",
  "no-meaningless-void-operator",
  "no-misused-spread",
  "no-redundant-type-constituents",
  "no-unsafe-unary-minus",
  "no-useless-default-assignment",
  "require-array-sort-compare",
  "restrict-template-expressions",
  "unbound-method",
]

const tsFileGlobs = [
  "**/*.ts",
  "**/*.tsx",
  "**/*.mts",
  "**/*.cts",
]

/** @public */
export interface TypescriptProfileOptions {
  /**
   * Enable type-aware rules (`switch-exhaustiveness-check`, `consistent-type-exports`).
   * Requires the optional `oxlint-tsgolint` peer dependency.
   * @defaultValue `true`
   */
  typeAware?: boolean
}

/**
 * A config that enables TypeScript-aware linting through Oxlint's built-in
 * `typescript` plugin, plus the `@cptn-fizzbin` JS plugin. Includes opinionated
 * rules for type imports, exhaustive switches, and unused variables.
 * @internal
 */
export const typescript = createProfileFactory<TypescriptProfileOptions>((opts = {}) => {
  if (!detectTypescript()) return {}

  const typeAware = opts.typeAware ?? true

  return {
    plugins: ["typescript"],
    jsPlugins: [
      { name: "@cptn-fizzbin", specifier: "@cptn-fizzbin/oxlint-plugin/plugin" },
    ],
    ...(typeAware && { options: { typeAware: true } }),
    // Top level rather than in the override, so they're also off for JS files
    rules: Object.fromEntries(typeCheckedOnlyRules.map((rule) => [`typescript/${rule}`, "off"])),
    overrides: [
      {
        files: tsFileGlobs,
        rules: {
          "typescript/ban-ts-comment": "error",
          "typescript/consistent-type-imports": "error",
          "typescript/no-explicit-any": "error",
          "typescript/no-namespace": "error",
          "typescript/no-require-imports": "error",
          "typescript/no-unsafe-function-type": "error",
          "typescript/no-empty-object-type": "off",
          "no-unused-vars": [
            "error",
            {
              ignoreRestSiblings: true,
              argsIgnorePattern: "^_",
              caughtErrorsIgnorePattern: "^_",
              destructuredArrayIgnorePattern: "^_",
              varsIgnorePattern: "^_",
            },
          ],
          "@cptn-fizzbin/no-as-unknown-as": "error",
          // TypeScript's own overload checking supersedes this rule
          "no-redeclare": "off",
          // typescript/switch-exhaustiveness-check handles this more precisely
          "default-case": "off",
          ...(typeAware && {
            "typescript/consistent-type-exports": "error",
            "typescript/switch-exhaustiveness-check": [
              "error",
              {
                allowDefaultCaseForExhaustiveSwitch: true,
                considerDefaultExhaustiveForUnions: true,
                requireDefaultForNonUnion: true,
              },
            ],
          }),
        },
      },
    ],
  }
})
