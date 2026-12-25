import { copyFile, mkdir, rm, writeFile } from "node:fs/promises"
import { dirname, posix, relative, resolve, sep } from "node:path"

import { readApiPages } from "./api.ts"
import { bundleClient } from "./bundle.ts"
import { loadComponentPages } from "./components.ts"
import type { DocsConfig, NavItemConfig } from "./config.ts"
import { findComponentFiles, readContent, readExternalContent, isExternal } from "./content.ts"
import { createMarkdownRenderer } from "./markdown.ts"
import { API_DIR, buildSite, joinRoute } from "./navigation.ts"
import { inspectComponent } from "./renderComponent.tsx"
import type { Assets } from "./renderPage.tsx"
import { escapeHtml, renderPage } from "./renderPage.tsx"
import type { PageData, SearchEntry } from "./types.ts"
import { routeUrl } from "./types.ts"

/**
 * Options for {@link buildDocs}.
 *
 * @public
 */
export interface BuildOptions {
  /** Reuses a previous browser bundle instead of building one. */
  assets?: BuildResult["assets"]
  /** HTML appended to every page. */
  extraScript?: string
}

/**
 * The outcome of a build.
 *
 * @public
 */
export interface BuildResult {
  pages: number
  /** Problems that did not stop the build, such as broken links. */
  warnings: string[]
  assets: { script: string; styles: string[] }
}

const contains = (parent: string, child: string): boolean => {
  const path = relative(parent, child)
  return path === "" || !path.startsWith("..")
}

/** Replaces `{ api: true }` entries with the directory of generated pages. */
function expandApi(items: NavItemConfig[], api: NonNullable<DocsConfig["api"]>, state: { used: boolean }): NavItemConfig[] {
  return items.map((item) => {
    if (typeof item === "string") return item
    if ("api" in item) {
      state.used = true
      return { directory: API_DIR, label: item.label ?? api.label, path: item.path ?? api.path }
    }
    if ("items" in item) return { ...item, items: expandApi(item.items, api, state) }
    return item
  })
}

/**
 * Renders the whole site into `config.outDir`.
 *
 * @public
 */
export async function buildDocs(config: DocsConfig, options: BuildOptions = {}): Promise<BuildResult> {
  const { content, outDir, base } = config
  // The output directory is emptied, so it must not hold any input.
  if (contains(outDir, config.root) || contains(outDir, content) || contains(content, outDir)) {
    throw new Error(`outDir (${outDir}) must not contain, or be inside, the project or content directory`)
  }

  const warnings: string[] = []
  const sources = await readContent(content, config.exclude)
  const componentFiles = await findComponentFiles(content, config.exclude)
  for (const page of await loadComponentPages(config, componentFiles)) sources.set(page.file, page)

  let items: NavItemConfig[] = config.nav ?? ["."]
  if (config.api) {
    for (const page of await readApiPages(config.root, config.api.models)) sources.set(page.file, page)
    const state = { used: false }
    items = expandApi(items, config.api, state)
    if (!state.used) items = [...items, { directory: API_DIR, label: config.api.label, path: config.api.path }]
  }

  for (const [file, page] of await readExternalContent(content, items, config.exclude)) sources.set(file, page)

  const site = buildSite(sources, items)
  const routes = new Map(site.pages.map((page) => [page.file, page.route]))
  for (const file of sources.keys()) {
    if (!routes.has(file)) warnings.push(`${file} is not in the navigation and was not built`)
  }

  let assets: Assets
  if (options.assets) {
    assets = options.assets
  } else {
    await rm(outDir, { recursive: true, force: true })
    const components = new Map(componentFiles.map((file) => [file, resolve(content, file)]))
    assets = await bundleClient(outDir, base, components)
  }

  const render = await createMarkdownRenderer()
  const search: SearchEntry[] = []
  const files = new Map<string, string>()
  const link = (index: number) => {
    const page = site.pages[index]
    return page && { label: page.navLabel, url: routeUrl(base, page.route) }
  }

  const write = async (file: string, data: string): Promise<void> => {
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, data)
  }

  const shared = {
    site: { title: config.title, base, header: config.header, footer: config.footer, theme: config.theme },
    nav: site.nav,
  }

  for (const [index, page] of site.pages.entries()) {
    const resolveUrl = (url: string, kind: "link" | "image"): string => {
      if (url.startsWith("/")) return `${base}${url.slice(1)}`
      const [path = "", hash] = url.split("#")
      const target = posix.join(posix.dirname(page.file), decodeURI(path))
      const suffix = hash === undefined ? "" : `#${hash}`

      const route = routes.get(target)
      if (route !== undefined) return `${routeUrl(base, route)}${suffix}`

      const asset = resolve(content, target)
      // A page from outside the content directory may bring its images with it.
      const inContent = contains(content, asset)
      if (kind === "image" && (inContent || (isExternal(page.file) && contains(config.root, asset)))) {
        const name = inContent ? target : posix.join("_external", relative(config.root, asset).split(sep).join("/"))
        files.set(asset, name)
        return `${base}_files/${encodeURI(name)}`
      }

      warnings.push(`${page.file}: broken or unpublished link "${url}"`)
      return url
    }

    // Filled while the component is inspected, for the links an MDX page renders.
    const urls: Record<string, string> = {}
    const collectUrl = (url: string, kind: "link" | "image"): string => urls[url] ??= resolveUrl(url, kind)

    const rendered = page.component
      ? {
          html: "",
          ...inspectComponent(page.component, { title: page.title, route: page.route, base }, config.theme, collectUrl),
        }
      : await render(page.body, page.title, { resolveUrl })
    const data: PageData = {
      ...shared,
      route: page.route,
      title: page.title,
      sidebar: page.frontmatter.sidebar,
      html: rendered.html,
      component: page.component ? page.file : undefined,
      urls: page.component ? urls : undefined,
      headings: rendered.headings,
      hero: page.route === "/" ? config.hero : undefined,
      previous: link(index - 1),
      next: link(index + 1),
    }

    await write(resolve(outDir, `.${joinRoute("/", page.route)}`, "index.html"), renderPage(data, assets, options.extraScript, page.component))
    search.push({
      title: page.title.replace(/`/g, ""),
      url: routeUrl(base, page.route),
      headings: rendered.headings.map((heading) => heading.text),
      text: rendered.text.slice(0, 5000),
    })
  }

  const fallback = (route: string, title: string, html: string): PageData =>
    ({ ...shared, route, title, html, headings: [] })

  if (!site.pages.some((page) => page.route === "/")) {
    const list = site.pages.map((page) => `<li><a href="${escapeHtml(routeUrl(base, page.route))}">${escapeHtml(page.navLabel)}</a></li>`)
    const data = fallback("/", config.title, `<h1>${escapeHtml(config.title)}</h1><ul>${list.join("")}</ul>`)
    await write(resolve(outDir, "index.html"), renderPage(data, assets, options.extraScript))
  }

  const missing = fallback("/404", "Page not found", `<h1>Page not found</h1><p><a href="${escapeHtml(base)}">Return home</a></p>`)
  await write(resolve(outDir, "404.html"), renderPage(missing, assets, options.extraScript))
  await write(resolve(outDir, "search.json"), JSON.stringify(search))

  for (const [from, to] of files) {
    const destination = resolve(outDir, "_files", to)
    await mkdir(dirname(destination), { recursive: true })
    await copyFile(from, destination).catch(() => warnings.push(`Missing image: ${to}`))
  }

  return { pages: site.pages.length, warnings, assets }
}
