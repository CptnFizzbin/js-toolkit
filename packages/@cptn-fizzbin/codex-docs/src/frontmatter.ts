import { parse } from "yaml"
import { z } from "zod"

const frontmatterSchema = z.looseObject({
  /** The page's URL segment. */
  name: z.string().optional(),
  title: z.string().optional(),
  navLabel: z.string().optional(),
  /** The page's full route. Relative values are resolved against its section. */
  path: z.string().optional(),
  order: z.number().optional(),
  /** `false` hides the navigation sidebar. */
  sidebar: z.boolean().optional(),
  /** `true` shows the page's place in the navigation above it. */
  breadcrumbs: z.boolean().optional(),
})

export type Frontmatter = z.output<typeof frontmatterSchema>

export function validateFrontmatter(value: unknown, file: string): Frontmatter {
  const result = frontmatterSchema.safeParse(value ?? {})
  if (!result.success) {
    throw new Error(`Invalid front matter in ${file}:\n${z.prettifyError(result.error)}`)
  }

  return result.data
}

export function parseFrontmatter(source: string, file: string): { data: Frontmatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n?---[ \t]*(?:\r?\n|$)/.exec(source)
  if (!match) return { data: {}, body: source }

  return { data: validateFrontmatter(parse(match[1] ?? ""), file), body: source.slice(match[0].length) }
}
