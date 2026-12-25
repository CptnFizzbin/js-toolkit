import { glob, readFile } from "node:fs/promises"
import { matchesGlob, posix, resolve, sep } from "node:path"

import type { ComponentType } from "react"

import type { NavItemConfig } from "./config.ts"
import type { Frontmatter } from "./frontmatter.ts"
import { parseFrontmatter } from "./frontmatter.ts"
import type { PageProps } from "./types.ts"

/** Extensions of the files that can be pages. */
export const PAGE_EXTENSION = /\.(?:mdx?|tsx|jsx)$/i

/** A markdown or component page before its route is known. */
export interface SourcePage {
  /** Path relative to the content directory, with `/` separators. */
  file: string
  frontmatter: Frontmatter
  /** Markdown or MDX source. Empty for `.tsx` and `.jsx` pages. */
  body: string
  /** Set for pages written as React components. */
  component?: ComponentType<PageProps>
}

export function createSourcePage(file: string, source: string): SourcePage {
  const { data, body } = parseFrontmatter(source, file)
  return { file, frontmatter: data, body }
}

async function findFiles(contentDir: string, pattern: string, exclude: string[]): Promise<string[]> {
  const files: string[] = []
  for await (const entry of glob(pattern, { cwd: contentDir })) {
    const file = entry.split(sep).join("/")
    if (file.split("/").includes("node_modules")) continue
    if (exclude.some((excluded) => matchesGlob(file, excluded))) continue
    files.push(file)
  }

  return files.sort()
}

/**
 * Component files that are pages. Files and folders starting with `_` are
 * helpers, and tests and stories are skipped.
 */
export async function findComponentFiles(contentDir: string, exclude: string[]): Promise<string[]> {
  const files = await findFiles(contentDir, "**/*.{tsx,jsx,mdx}", exclude)

  return files.filter((file) =>
    !file.split("/").some((segment) => segment.startsWith("_")) && !/\.(?:test|spec|stories)\.(?:[jt]sx|mdx)$/.test(file))
}

export async function readContent(contentDir: string, exclude: string[]): Promise<Map<string, SourcePage>> {
  const pages = new Map<string, SourcePage>()
  for (const file of await findFiles(contentDir, "**/*.md", exclude)) {
    pages.set(file, createSourcePage(file, await readFile(resolve(contentDir, file), "utf8")))
  }

  return pages
}

/** Whether a path relative to the content directory leaves it. */
export const isExternal = (file: string): boolean => file === ".." || file.startsWith("../")

/** The markdown pages and directories outside the content directory that `nav` names. */
export function findExternalEntries(items: NavItemConfig[]): { pages: string[]; directories: string[] } {
  const pages: string[] = []
  const directories: string[] = []
  const walk = (list: NavItemConfig[]): void => {
    for (const item of list) {
      if (typeof item === "string") {
        const path = posix.normalize(item)
        if (isExternal(path)) (PAGE_EXTENSION.test(path) ? pages : directories).push(path)
      } else if ("page" in item) {
        walk([item.page])
      } else if ("directory" in item) {
        walk([item.directory])
      } else if ("items" in item) {
        walk(item.items)
      }
    }
  }
  walk(items)

  return { pages, directories: directories.map((directory) => directory.replace(/\/$/, "")) }
}

/**
 * Reads the markdown that `nav` names outside the content directory. Component
 * pages are only taken from inside it.
 */
export async function readExternalContent(
  contentDir: string,
  items: NavItemConfig[],
  exclude: string[],
): Promise<Map<string, SourcePage>> {
  const { pages, directories } = findExternalEntries(items)
  const files = pages.filter((file) => file.toLowerCase().endsWith(".md"))
  for (const directory of directories) {
    const found = await findFiles(resolve(contentDir, directory), "**/*.md", exclude)
    files.push(...found.map((file) => posix.join(directory, file)))
  }

  const sources = new Map<string, SourcePage>()
  for (const file of files) {
    // A file that is not there is reported by the navigation.
    const source = await readFile(resolve(contentDir, file), "utf8").catch(() => undefined)
    if (source !== undefined) sources.set(file, createSourcePage(file, source))
  }

  return sources
}

/** The text of the first level-one heading outside code fences. */
export function firstHeading(body: string): string | undefined {
  const match = /^#[ \t]+(.+?)[ \t]*#*[ \t]*$/m.exec(body.replace(/^(```|~~~)[\s\S]*?^\1/gm, ""))
  return match?.[1]?.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "")
}
