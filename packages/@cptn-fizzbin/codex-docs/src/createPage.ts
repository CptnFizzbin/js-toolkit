import type { ReactNode } from "react"

import type { PageProps } from "./types.ts"

/**
 * The settings of a component page. They mean the same as the front matter of a
 * markdown page.
 *
 * @public
 */
export interface PageConfig {
  /** The page's URL segment. */
  name?: string
  title?: string
  /** Sidebar label. */
  navLabel?: string
  /** The page's full route. Relative values are resolved against its section. */
  path?: string
  /** Position within a directory. */
  order?: number
  /** `false` hides the navigation sidebar. */
  sidebar?: boolean
  /** `true` shows the page's place in the navigation above it. */
  breadcrumbs?: boolean
}

/**
 * A component page, as made by {@link createPage}.
 *
 * @public
 */
export interface PageDefinition {
  config?: PageConfig
  /** Rendered as a React component, so it may use hooks. */
  render: (props: PageProps) => ReactNode
}

/**
 * Defines a page written in React. A `.tsx` or `.jsx` file in the content
 * directory must default export the result.
 *
 * @public
 */
export function createPage(page: PageDefinition): PageDefinition {
  return page
}
