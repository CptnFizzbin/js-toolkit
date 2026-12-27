import { posix } from "node:path"

import type { NavItemConfig } from "./config.ts"
import type { SourcePage } from "./content.ts"
import { firstHeading, isExternal, PAGE_EXTENSION } from "./content.ts"

/** A node of the rendered navigation tree. */
export interface NavNode {
  label: string
  /** Route of the page or section, such as `/nexus-di/scopes`. */
  path?: string
  /** External link target. */
  href?: string
  /** Whether a page exists at `path`. */
  hasPage: boolean
  children: NavNode[]
}

export interface RoutedPage extends SourcePage {
  route: string
  title: string
  navLabel: string
}

export interface Site {
  nav: NavNode[]
  /** Pages in navigation order. */
  pages: RoutedPage[]
}

interface Overrides {
  label?: string
  title?: string
  path?: string
  name?: string
}

export function slugify(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s+/g, "-")
}

function titleCase(segment: string): string {
  return segment.split(/[-_\s]+/).filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

/** Resolves `path` against `base`, returning a route without a trailing slash (except `/`). */
export function joinRoute(base: string, path: string): string {
  const joined = posix.normalize(posix.resolve(base, path))
  return joined.length > 1 ? joined.replace(/\/$/, "") : joined
}

/** Folder of the generated API pages. A `.` directory does not include it. */
export const API_DIR = "__api__"

const isIndex = (file: string): boolean => /(?:^|\/)(?:index|readme)\.(?:mdx?|tsx|jsx)$/i.test(file)

const stem = (file: string): string => posix.basename(file).replace(PAGE_EXTENSION, "")

const isUnder = (route: string, section: string): boolean =>
  section === "/" || route === section || route.startsWith(`${section}/`)

const cleanDir = (dir: string): string => posix.normalize(dir).replace(/^\.?\/|\/$/g, "").replace(/^\.$/, "")

/** The nodes from the top of `nav` down to the one at `route`, or none if it is not there. */
export function findTrail(nav: NavNode[], route: string): NavNode[] {
  for (const node of nav) {
    if (node.path === route) return [node]
    const below = findTrail(node.children, route)
    if (below.length > 0) return [node, ...below]
  }

  return []
}

/**
 * Builds the navigation tree and assigns each page its route.
 *
 * For every value, front matter wins over the config file, which wins over the
 * folder structure.
 */
export function buildSite(sources: Map<string, SourcePage>, items: NavItemConfig[]): Site {
  const root: NavNode = { label: "", path: "/", hasPage: false, children: [] }
  const sections = new Map<string, NavNode>([["/", root]])
  const pageNodes = new Map<string, NavNode>()
  const routed = new Map<string, RoutedPage>()
  const claimed = new Set<string>()

  const isDirectory = (entry: string): boolean => !PAGE_EXTENSION.test(entry)

  const normalizeItem = (item: NavItemConfig): Exclude<NavItemConfig, string> => {
    if (typeof item !== "string") return item
    return isDirectory(item) ? { directory: item } : { page: item }
  }

  // Files listed by name are left out of any directory that would also match them.
  const claimExplicit = (list: NavItemConfig[]): void => {
    for (const item of list.map(normalizeItem)) {
      if ("page" in item) claimed.add(posix.normalize(item.page))
      if ("items" in item) claimExplicit(item.items)
    }
  }

  const ensureSection = (route: string, label?: string, parent?: NavNode): NavNode => {
    const existing = sections.get(route)
    if (existing) return existing

    let container = parent?.path !== undefined && isUnder(route, parent.path) ? parent : undefined
    if (!container) {
      const above = posix.dirname(route)
      container = ensureSection(above)
    }

    const node: NavNode = { label: label ?? titleCase(posix.basename(route)), path: route, hasPage: false, children: [] }
    container.children.push(node)
    sections.set(route, node)
    return node
  }

  const describe = (source: SourcePage, fallbackName: string, overrides: Overrides) => {
    const title = source.frontmatter.title ?? overrides.title ?? firstHeading(source.body) ?? titleCase(fallbackName)
    const navLabel = source.frontmatter.navLabel ?? overrides.label ?? title
    return { title, navLabel }
  }

  const addPage = (source: SourcePage, route: string, parent: NavNode, overrides: Overrides = {}): void => {
    const clash = routed.get(route)
    if (clash) throw new Error(`Both ${clash.file} and ${source.file} resolve to "${route}"`)

    const fallbackName = route === "/" ? "home" : posix.basename(route)
    const { title, navLabel } = describe(source, fallbackName, overrides)
    routed.set(route, { ...source, route, title, navLabel })

    const section = sections.get(route)
    if (section && section !== root) {
      section.hasPage = true
      // A section's own label comes from config; only front matter overrides it.
      section.label = source.frontmatter.navLabel ?? section.label
      pageNodes.set(route, section)
      return
    }

    let container = parent.path !== undefined && isUnder(route, parent.path) ? parent : undefined
    container ??= route === "/" ? root : ensureSection(posix.dirname(route))

    const node: NavNode = { label: navLabel, path: route, hasPage: true, children: [] }
    if (route === "/") container.children.unshift(node)
    else container.children.push(node)
    pageNodes.set(route, node)
  }

  const addPageItem = (item: Extract<NavItemConfig, { page: string }>, parent: NavNode): void => {
    const file = posix.normalize(item.page)
    const source = sources.get(file)
    if (!source) throw new Error(`Navigation refers to a missing page: ${item.page}`)

    const base = parent.path ?? "/"
    const name = source.frontmatter.name ?? item.name
    // An index or README outside the content directory is named after its folder,
    // as it is no section's own page.
    const fromFolder = isExternal(file)
      ? (name ?? (isIndex(file) ? posix.basename(posix.dirname(file)) : stem(file)))
      : isIndex(file) ? (name ?? ".") : (name ?? stem(file))
    addPage(source, joinRoute(base, source.frontmatter.path ?? item.path ?? fromFolder), parent, item)
  }

  const addDirectory = (item: Extract<NavItemConfig, { directory: string }>, parent: NavNode): void => {
    const dir = cleanDir(item.directory)
    const prefix = dir ? `${dir}/` : ""
    const files = [...sources.values()].filter((page) => page.file.startsWith(prefix) && !claimed.has(page.file)
      && (dir === API_DIR || !page.file.startsWith(`${API_DIR}/`))
      && (isExternal(dir) || !isExternal(page.file)))
    if (files.length === 0) {
      if ([...claimed].some((file) => file.startsWith(prefix))) return
      throw new Error(`Navigation refers to a directory with no pages: ${item.directory}`)
    }

    const indexOf = (folder: string): SourcePage | undefined =>
      files.find((page) => isIndex(page.file) && cleanDir(posix.dirname(page.file)) === folder)

    const base = parent.path ?? "/"
    const folders = new Map<string, NavNode>()

    // The section for a folder. An index page's front matter moves the whole folder.
    const folderNode = (folder: string): NavNode => {
      const known = folders.get(folder)
      if (known) return known

      const isTop = folder === dir
      const container = isTop ? parent : folderNode(cleanDir(posix.dirname(folder)))
      const index = indexOf(folder)
      const front = index?.frontmatter
      const segment = front?.name ?? posix.basename(folder)
      const fallback = isTop
        ? (item.path ?? (dir ? front?.name ?? posix.basename(dir) : "."))
        : segment
      const route = joinRoute(isTop ? base : container.path ?? "/", front?.path ?? fallback)
      const configLabel = isTop ? item.label : undefined
      const label = front?.navLabel ?? configLabel
        ?? (index ? describe(index, posix.basename(folder), {}).navLabel : undefined)

      // A directory mounted where its parent already is adds no extra level.
      const node = route === container.path ? container : ensureSection(route, label, container)
      folders.set(folder, node)
      return node
    }

    const entries = files.map((source) => {
      const folder = cleanDir(posix.dirname(source.file))
      const name = source.frontmatter.name ?? stem(source.file)
      return { source, folder, name, index: isIndex(source.file) }
    })
    entries.sort((a, b) =>
      (a.source.frontmatter.order ?? Infinity) - (b.source.frontmatter.order ?? Infinity)
      || Number(b.index) - Number(a.index)
      || a.source.file.localeCompare(b.source.file))

    for (const { source, folder, name, index } of entries) {
      const node = folderNode(folder)
      const route = index
        ? (node === root ? joinRoute("/", source.frontmatter.path ?? ".") : node.path ?? "/")
        : joinRoute(node.path ?? "/", source.frontmatter.path ?? name)
      addPage(source, route, node)
    }
  }

  const walk = (list: NavItemConfig[], parent: NavNode): void => {
    for (const item of list.map(normalizeItem)) {
      if ("page" in item) {
        addPageItem(item, parent)
      } else if ("directory" in item) {
        addDirectory(item, parent)
      } else if ("href" in item) {
        parent.children.push({ label: item.label, href: item.href, hasPage: false, children: [] })
      } else if ("items" in item) {
        const route = joinRoute(parent.path ?? "/", item.path ?? slugify(item.label))
        const node = route === parent.path ? parent : ensureSection(route, item.label, parent)
        walk(item.items, node)
      }
    }
  }

  claimExplicit(items)
  walk(items, root)

  const pages: RoutedPage[] = []
  const collect = (node: NavNode): void => {
    const page = node.path !== undefined && pageNodes.get(node.path) === node ? routed.get(node.path) : undefined
    if (page) pages.push(page)
    node.children.forEach(collect)
  }
  collect(root)

  return { nav: root.children, pages }
}
