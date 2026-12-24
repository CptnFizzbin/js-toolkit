import type { DocsConfig } from "./config.ts"
import type { Heading } from "./markdown.ts"
import type { NavNode } from "./navigation.ts"

export interface PageLink {
  label: string
  url: string
}

/** Everything a page needs to render. */
export interface PageData {
  site: Pick<DocsConfig, "title" | "base" | "header" | "footer" | "theme">
  nav: NavNode[]
  route: string
  title: string
  html: string
  headings: Heading[]
  hero?: DocsConfig["hero"]
  previous?: PageLink
  next?: PageLink
}

/**
 * What the browser needs to hydrate a page. The article's HTML is left out: it is
 * already in the document and is never written again.
 */
export type ClientData = Omit<PageData, "html"> & { html?: string }

/** One page of the search index. */
export interface SearchEntry {
  title: string
  url: string
  headings: string[]
  text: string
}

/** The URL of a route under the site's base path. */
export function routeUrl(base: string, route: string): string {
  return route === "/" ? base : `${base}${route.slice(1)}/`
}
