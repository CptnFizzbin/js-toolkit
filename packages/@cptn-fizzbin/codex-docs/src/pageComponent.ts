import type { PageConfig, PageDefinition } from "./createPage.ts"

/** The page a module default exports, if it has the shape `createPage` makes. */
export function pageDefinition(module: unknown): (Omit<PageDefinition, "config"> & { config: PageConfig }) | undefined {
  const page = (module as { default?: Partial<PageDefinition> }).default

  return typeof page?.render === "function" ? { config: page.config ?? {}, render: page.render } : undefined
}
