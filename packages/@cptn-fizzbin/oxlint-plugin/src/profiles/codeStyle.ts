import stylistic from "@stylistic/eslint-plugin"
import type { OxlintConfig } from "oxlint"

import { createProfileFactory } from "../utils/profileFactory.ts"
import { detectPrettier, hasDependencyInAncestors } from "../utils/projectDetection.ts"
import { resolvePathAliases } from "./pathAliases.lib.ts"

/**
 * Detects whether `@cptn-fizzbin/eslint-plugin` is installed, in which case
 * ESLint is assumed to format (the hybrid setup) and `codeStyle` stays off by default.
 * @public
 */
export function detectEslintFormatter(): boolean {
  return hasDependencyInAncestors(process.cwd(), "@cptn-fizzbin/eslint-plugin")
}

/**
 * Whether `codeStyle` should be included by default: not when Prettier or the ESLint formatter is in charge.
 * @public
 */
export function detectCodeStyle(): boolean {
  return !detectPrettier() && !detectEslintFormatter()
}

/** @public */
export interface CodeStyleProfileOptions {
  /**
   * Also enforce import ordering and grouping (`perfectionist/sort-imports`),
   * the counterpart of the ESLint plugin's `import-x/order`.
   * @defaultValue `true`
   */
  sortImports?: boolean
}

/**
 * The stylistic rule set, identical to the ESLint plugin's `codeStyle`:
 * `@stylistic/eslint-plugin` customized for 2-space indent, double quotes,
 * no semicolons, `1tbs`, plus the operator line-break overrides.
 */
function createStylisticRules() {
  const { rules } = stylistic.configs.customize({
    indent: 2,
    quotes: "double",
    semi: false,
    jsx: true,
    arrowParens: true,
    braceStyle: "1tbs",
  })

  return {
    ...rules,
    "@stylistic/jsx-one-expression-per-line": "off",
    "@stylistic/operator-linebreak": [
      "error",
      "before",
      {
        overrides: {
          "=": "after",
          "+=": "after",
          "-=": "after",
          "*=": "after",
        },
      },
    ],
    "@stylistic/member-delimiter-style": [
      "error",
      {
        multiline: {
          delimiter: "none",
        },
      },
    ],
  } as NonNullable<OxlintConfig["rules"]>
}

/**
 * Character order matching `import-x`'s segment-wise comparison: `/` sorts
 * before other characters (so `eslint/config` comes before `eslint-plugin-react`),
 * but after `.` (so `../x` comes before `./x`), then printable ASCII by char
 * code (uppercase first). Characters outside the alphabet sort last.
 */
const importAlphabet = `./${
  Array.from({ length: 0x7e - 0x20 + 1 }, (_, index) => String.fromCodePoint(0x20 + index))
    .filter((character) => character !== "/" && character !== ".")
    .join("")
}`

/**
 * Mirrors the ESLint plugin's `import-x/order` setup: builtin, external,
 * internal (`#`-prefixed aliases), parent/sibling, then index, with a blank
 * line between groups and alphabetical order inside each. Type imports sort
 * alongside value imports.
 */
function createSortImportsRule(): NonNullable<OxlintConfig["rules"]> {
  const prefixes = Object.keys(resolvePathAliases({ warn: false }))

  return {
    "perfectionist/sort-imports": [
      "error",
      {
        type: "custom",
        alphabet: importAlphabet,
        order: "asc",
        newlinesBetween: 1,
        internalPattern: prefixes.map((prefix) => `^${prefix.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}(/|$)`),
        groups: [
          ["value-builtin", "type-builtin"],
          ["value-external", "type-external"],
          ["value-internal", "type-internal"],
          // `./index.ts` counts as a sibling for import-x, so index shares the group
          [
            "value-parent",
            "type-parent",
            "value-sibling",
            "type-sibling",
            "value-index",
            "type-index",
          ],
          "unknown",
        ],
      },
    ],
  }
}

/**
 * Profile factory for the `codeStyle` config: runs `@stylistic/eslint-plugin`
 * (and `eslint-plugin-perfectionist` for import order) inside Oxlint as JS
 * plugins, so formatting needs no ESLint. Rule names keep the `@stylistic/`
 * prefix, so existing disable comments and overrides carry over.
 *
 * Skipped by `recommended` when Prettier or `@cptn-fizzbin/eslint-plugin`
 * (which formats under the hybrid setup) is detected.
 * @internal
 */
export const codeStyle = createProfileFactory<CodeStyleProfileOptions>((opts = {}) => {
  const sortImports = opts.sortImports ?? true

  return {
    jsPlugins: [
      { name: "@stylistic", specifier: "@cptn-fizzbin/oxlint-plugin/stylistic-plugin" },
      ...(sortImports
        ? [{ name: "perfectionist", specifier: "@cptn-fizzbin/oxlint-plugin/perfectionist-plugin" }]
        : []),
    ],
    rules: {
      ...createStylisticRules(),
      ...(sortImports && createSortImportsRule()),
    },
  }
})
