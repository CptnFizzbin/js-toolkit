import type { DocsConfig } from "./config.ts"
import type { Heading } from "./markdown.ts"
import type { NavNode } from "./navigation.ts"

/**
 * The props given to a page written as a React component.
 *
 * @public
 */
export interface PageProps {
  title: string
  /** Route of this page, such as `/guides/demo`. */
  route: string
  /** Path the site is hosted under, with leading and trailing slashes. */
  base: string
}

export interface PageLink {
  label: string
  url: string
}

/** One step of a breadcrumb trail. A section without a page has no `url`. */
export interface Breadcrumb {
  label: string
  url?: string
}

/** Everything a page needs to render. */
export interface PageData {
  site: Pick<DocsConfig, "title" | "base" | "header" | "footer" | "theme" | "banner"> & {
    /** The published URL of the favicon. */
    favicon?: string
  }
  nav: NavNode[]
  /** `false` hides the navigation sidebar. */
  sidebar?: boolean
  route: string
  title: string
  /** From the top section down to this page. Set for pages that ask for it. */
  breadcrumbs?: Breadcrumb[]
  html: string
  /** Content file of the component to render in place of `html`. */
  component?: string
  /** Published URLs of the relative links and images of an MDX page. */
  urls?: Record<string, string>
  headings: Heading[]
  /** Where the page's source can be edited. */
  editUrl?: string
  hero?: DocsConfig["hero"]
  previous?: PageLink
  next?: PageLink
}

/**
 * What the browser needs to hydrate a page. The article's HTML is left out: it is
 * already in the document and is never written again.
 */
export type ClientData = Omit<PageData, "html">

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
