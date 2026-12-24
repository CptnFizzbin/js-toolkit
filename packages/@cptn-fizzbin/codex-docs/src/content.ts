import { glob, readFile } from "node:fs/promises"
import { matchesGlob, resolve, sep } from "node:path"

import type { Frontmatter } from "./frontmatter.ts"
import { parseFrontmatter } from "./frontmatter.ts"

/** A markdown page before its route is known. */
export interface SourcePage {
  /** Path relative to the content directory, with `/` separators. */
  file: string
  frontmatter: Frontmatter
  body: string
}

export function createSourcePage(file: string, source: string): SourcePage {
  const { data, body } = parseFrontmatter(source, file)
  return { file, frontmatter: data, body }
}

export async function readContent(contentDir: string, exclude: string[]): Promise<Map<string, SourcePage>> {
  const files: string[] = []
  for await (const entry of glob("**/*.md", { cwd: contentDir })) {
    const file = entry.split(sep).join("/")
    if (file.split("/").includes("node_modules")) continue
    if (exclude.some((pattern) => matchesGlob(file, pattern))) continue
    files.push(file)
  }

  const pages = new Map<string, SourcePage>()
  for (const file of files.sort()) {
    pages.set(file, createSourcePage(file, await readFile(resolve(contentDir, file), "utf8")))
  }

  return pages
}

/** The text of the first level-one heading outside code fences. */
export function firstHeading(body: string): string | undefined {
  const match = /^#[ \t]+(.+?)[ \t]*#*[ \t]*$/m.exec(body.replace(/^(```|~~~)[\s\S]*?^\1/gm, ""))
  return match?.[1]?.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "")
}
