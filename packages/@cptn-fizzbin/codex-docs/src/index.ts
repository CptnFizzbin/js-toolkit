/**
 * Codex Docs, a small static documentation site generator for markdown and API Extractor
 * models.
 *
 * @packageDocumentation
 */
export type { BuildOptions, BuildResult } from "./build.ts"
export { buildDocs } from "./build.ts"
export type { DocsConfig, DocsLink, DocsLinkGroup, DocsPalette, LoadDocsConfigOptions, NavItemConfig } from "./config.ts"
export { loadDocsConfig } from "./config.ts"
export type { PageConfig, PageDefinition } from "./createPage.ts"
export { createPage } from "./createPage.ts"
export type { PageProps } from "./types.ts"
