import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * Patterns excluded from the filename convention by default: TanStack Router's
 * file-based routing requires names like `__root.tsx`, `$postId.tsx` and `posts.$postId.tsx`.
 */
const defaultFilenamesIgnore: string[] = [
  "**/routes/**",
]

/**
 * Filename cases supported by `unicorn/filename-case`.
 * @public
 */
type FilenameCase = "CAMEL_CASE" | "PASCAL_CASE" | "SNAKE_CASE" | "KEBAB_CASE"

/** @public */
export interface FilenamesProfileOptions {
  /** Globs exempt from the convention. @defaultValue `["**\/routes/**"]` */
  ignore: string[]

  /** Map of file glob to the case its file names must use. @defaultValue `{ "**\/*.{ts,tsx}": "CAMEL_CASE" }` */
  filenameConventions: Record<string, FilenameCase>
}

const unicornCases = {
  CAMEL_CASE: "camelCase",
  PASCAL_CASE: "pascalCase",
  SNAKE_CASE: "snakeCase",
  KEBAB_CASE: "kebabCase",
} as const satisfies Record<FilenameCase, string>

/**
 * Profile factory for the `filenames` config, enforcing camelCase file names for `.ts`/`.tsx`
 * files via `unicorn/filename-case`. Files matching {@link defaultFilenamesIgnore} (TanStack Router route
 * paths) or any of the extra `ignore` glob patterns are exempt.
 *
 * Unlike `eslint-plugin-check-file`, `unicorn/filename-case` only supports the
 * camel, pascal, snake and kebab cases (no `SCREAMING_SNAKE_CASE`, `FLAT_CASE`
 * or custom patterns). Note that enabling the `unicorn` plugin also enables
 * its `correctness` rules.
 * @internal
 */
export const filenames = createProfileFactory<FilenamesProfileOptions>((opts = {}) => {
  const conventions = opts.filenameConventions ?? { "**/*.{ts,tsx}": "CAMEL_CASE" }
  const ignore = opts.ignore ?? defaultFilenamesIgnore

  return {
    plugins: ["unicorn"],
    overrides: Object.entries(conventions).map(([pattern, convention]) => {
      const caseName = unicornCases[convention as FilenameCase] as string | undefined
      if (!caseName) {
        throw new Error(
          `Unsupported filename convention "${convention}" for "${pattern}". `
          + `Oxlint's unicorn/filename-case supports: ${Object.keys(unicornCases).join(", ")}.`,
        )
      }

      return {
        files: [pattern],
        excludeFiles: ignore,
        rules: {
          "unicorn/filename-case": ["error", { case: caseName }],
        },
      }
    }),
  }
})
