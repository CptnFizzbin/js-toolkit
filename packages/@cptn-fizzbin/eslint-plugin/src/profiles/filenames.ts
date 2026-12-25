import { defineConfig } from "eslint/config"
import checkFile from "eslint-plugin-check-file"

import { createProfileFactory } from "../utils/profileFactory.ts"

/**
 * Patterns excluded from the filename convention by default: TanStack Router's
 * file-based routing requires names like `__root.tsx`, `$postId.tsx` and `posts.$postId.tsx`.
 */
const defaultFilenamesIgnore: string[] = [
  "**/routes/**",
]

/** @public */
export interface FilenamesProfileOptions {
  ignore: string[]

  filenameConventions: {
    [pattern: string]:
      | "CAMEL_CASE"
      | "PASCAL_CASE"
      | "SNAKE_CASE"
      | "KEBAB_CASE"
      | "SCREAMING_SNAKE_CASE"
      | "FLAT_CASE"
      | (string & {})
  }
}

/**
 * Profile factory for the `filenames` config, enforcing camelCase file names for `.ts`/`.tsx`
 * files. Files matching {@link defaultFilenamesIgnore} (TanStack Router route
 * paths) or any of the extra `ignore` glob patterns are exempt.
 * @internal
 */
export const filenames = createProfileFactory<FilenamesProfileOptions>((opts = {}) => {
  return defineConfig(
    {
      name: "cptn-fizzbin/filenames",
      ignores: opts.ignore ?? defaultFilenamesIgnore,
      plugins: { "check-file": checkFile },
      rules: {
        "check-file/filename-naming-convention": [
          "error",
          opts.filenameConventions ?? { "**/*.{ts,tsx}": "CAMEL_CASE" },
          { ignoreMiddleExtensions: true },
        ],
      },
    },
  )
})
