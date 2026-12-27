import { existsSync } from "node:fs"
import { copyFile, mkdir, rm, writeFile } from "node:fs/promises"
import { basename, dirname, posix, relative, resolve, sep } from "node:path"

import { readApiPages } from "./api.ts"
import { bundleClient } from "./bundle.ts"
import { loadComponentPages } from "./components.ts"
import type { DocsConfig, NavItemConfig } from "./config.ts"
import { findComponentFiles, readContent, readExternalContent, isExternal } from "./content.ts"
import type { SiteLink } from "./links.ts"
import { checkLinks, findAnchorLinks, findAnchorTargets, safeDecode, splitUrl } from "./links.ts"
import { createMarkdownRenderer } from "./markdown.ts"
import { API_DIR, buildSite, findTrail, joinRoute } from "./navigation.ts"
import { inspectComponent } from "./renderComponent.tsx"
import type { Assets } from "./renderPage.tsx"
import { escapeHtml, renderPage } from "./renderPage.tsx"
import { copyStatic } from "./static.ts"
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

/** The links of the header and hero, which are published as written. */
function configLinks(config: DocsConfig, warnings: string[]): SiteLink[] {
  const { base } = config
  const header = config.header.links.flatMap((link) => "items" in link ? link.items : [link])
  const places = [["header", header], ["hero", config.hero?.actions ?? []]] as const
  const links: SiteLink[] = []

  for (const [from, list] of places) {
    for (const { href: url } of list) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue
      const { path, hash } = splitUrl(url)

      if (path.startsWith("/")) {
        if (`${path}/` === base) links.push({ from, url, path: "", hash })
        else if (path.startsWith(base)) links.push({ from, url, path: path.slice(base.length), hash })
        else warnings.push(`${from}: link "${url}" is outside the site's base "${base}"`)
      } else if (from === "header" && path) {
        // The header is on every page, and a relative link means something else on each.
        warnings.push(`${from}: relative link "${url}" breaks on some pages; start it with "${base}"`)
      } else {
        // The hero is on the home page only.
        links.push({ from, url, path, hash })
      }
    }
  }

  return links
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
  const { staticDir, favicon } = config
  if (staticDir !== undefined && (contains(outDir, staticDir) || contains(staticDir, outDir))) {
    throw new Error(`outDir (${outDir}) must not contain, or be inside, staticDir`)
  }
  if (favicon !== undefined && contains(outDir, favicon)) throw new Error(`favicon must not be inside outDir (${outDir})`)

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

  // Copied first, so that generated files win over static ones.
  await mkdir(outDir, { recursive: true })
  const staticFiles = new Set(staticDir === undefined ? [] : await copyStatic(staticDir, outDir))
  /** The files of the site other than its pages, relative to `outDir`. */
  const published = new Set(staticFiles)

  const write = async (file: string, data: string): Promise<void> => {
    const name = relative(outDir, file).split(sep).join("/")
    if (staticFiles.has(name)) warnings.push(`Static file ${name} was replaced by a generated file`)
    published.add(name)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, data)
  }

  let faviconUrl: string | undefined
  if (favicon !== undefined) {
    const name = `_files/_favicon/${basename(favicon)}`
    await mkdir(resolve(outDir, "_files/_favicon"), { recursive: true })
    await copyFile(favicon, resolve(outDir, name)).then(() => {
      faviconUrl = `${base}${encodeURI(name)}`
      published.add(name)
    }).catch(() => warnings.push(`Missing favicon: ${favicon}`))
  }

  const links = configLinks(config, warnings)
  /** The anchor targets of every page, by route. */
  const anchors = new Map<string, Set<string>>()

  const shared = {
    site: {
      title: config.title,
      base,
      header: config.header,
      footer: config.footer,
      theme: config.theme,
      banner: config.banner,
      favicon: faviconUrl,
    },
    nav: site.nav,
  }

  for (const [index, page] of site.pages.entries()) {
    const resolveUrl = (url: string, kind: "link" | "image"): string => {
      if (url.startsWith("/")) {
        const target = splitUrl(url.slice(1))
        links.push({ from: page.file, url, ...target })
        return `${base}${url.slice(1)}`
      }
      const [path = "", hash] = url.split("#")
      const target = posix.join(posix.dirname(page.file), decodeURI(path))
      const suffix = hash === undefined ? "" : `#${hash}`

      const route = routes.get(target)
      if (route !== undefined) {
        if (hash !== undefined) links.push({ from: page.file, url, path: route.slice(1), hash })
        return `${routeUrl(base, route)}${suffix}`
      }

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
          ...inspectComponent(page.component, { title: page.title, route: page.route, base }, config.theme, collectUrl),
        }
      : await render(page.body, page.title, { resolveUrl })
    anchors.set(page.route, findAnchorTargets(rendered.html))
    for (const hash of findAnchorLinks(rendered.html)) {
      links.push({ from: page.file, url: `#${hash}`, path: page.route.slice(1), hash })
    }
    // Generated pages have no source file to edit.
    const editUrl = config.editUrl === undefined || page.file.startsWith(`${API_DIR}/`)
      ? undefined
      : new URL(
        relative(config.root, resolve(content, page.file)).split(sep).map(encodeURIComponent).join("/"),
        config.editUrl,
      ).href
    const data: PageData = {
      ...shared,
      route: page.route,
      title: page.title,
      sidebar: page.frontmatter.sidebar,
      breadcrumbs: page.frontmatter.breadcrumbs
        ? findTrail(site.nav, page.route).map((node) => ({
            label: node.label,
            url: node.hasPage && node.path !== undefined ? routeUrl(base, node.path) : undefined,
          }))
        : undefined,
      // A component page renders itself, from its own module.
      html: page.component ? "" : rendered.html,
      component: page.component ? page.file : undefined,
      urls: page.component ? urls : undefined,
      headings: rendered.headings,
      editUrl,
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
    anchors.set("/", findAnchorTargets(data.html))
    await write(resolve(outDir, "index.html"), renderPage(data, assets, options.extraScript))
  }

  const missing = fallback("/404", "Page not found", `<h1>Page not found</h1><p><a href="${escapeHtml(base)}">Return home</a></p>`)
  await write(resolve(outDir, "404.html"), renderPage(missing, assets, options.extraScript))
  await write(resolve(outDir, "search.json"), JSON.stringify(search))

  for (const [from, to] of files) {
    const destination = resolve(outDir, "_files", to)
    await mkdir(dirname(destination), { recursive: true })
    await copyFile(from, destination)
      .then(() => published.add(`_files/${to}`))
      .catch(() => warnings.push(`Missing image: ${to}`))
  }

  const hasFile = (path: string): boolean => {
    const name = safeDecode(path)
    return published.has(name) || (name.startsWith("assets/") && existsSync(resolve(outDir, name)))
  }
  warnings.push(...checkLinks(links, anchors, hasFile))

  return { pages: site.pages.length, warnings, assets }
}
