import { dirname, resolve } from "node:path"

import { loadConfig } from "@cptn-fizzbin/configly"
import { z } from "zod"

/**
 * One entry of the `nav` list in `docs.config.yaml`. A plain string is a
 * page (`.md`, `.tsx` or `.jsx`) or a directory, relative to the content directory.
 * Markdown may be outside it, such as `../packages/json/README.md`.
 *
 * @public
 */
export type NavItemConfig =
  | string
  | { page: string; label?: string; title?: string; path?: string; name?: string }
  | { directory: string; label?: string; path?: string }
  | { api: true; label?: string; path?: string }
  | { label: string; href: string }
  | { label: string; path?: string; items: NavItemConfig[] }

const navItemSchema: z.ZodType<NavItemConfig> = z.lazy(() =>
  z.union([
    z.string(),
    z.strictObject({
      page: z.string(),
      label: z.string().optional(),
      title: z.string().optional(),
      path: z.string().optional(),
      name: z.string().optional(),
    }),
    z.strictObject({ directory: z.string(), label: z.string().optional(), path: z.string().optional() }),
    z.strictObject({ api: z.literal(true), label: z.string().optional(), path: z.string().optional() }),
    z.strictObject({ label: z.string(), href: z.string() }),
    z.strictObject({ label: z.string(), path: z.string().optional(), items: z.array(navItemSchema) }),
  ]))

const linkSchema = z.strictObject({ label: z.string(), href: z.string() })

const configSchema = z.strictObject({
  title: z.string().default("Documentation"),
  description: z.string().default(""),
  base: z.string().default("/").transform((base) => `/${base}/`.replace(/\/{2,}/g, "/")),
  content: z.string().default("docs"),
  outDir: z.string().default("build/docs"),
  exclude: z.array(z.string()).default([]),
  nav: z.array(navItemSchema).optional(),
  header: z.strictObject({ links: z.array(linkSchema).default([]) }).default({ links: [] }),
  footer: z.strictObject({ text: z.string() }).optional(),
  hero: z.strictObject({
    title: z.string().optional(),
    tagline: z.string(),
    actions: z.array(linkSchema).default([]),
  }).optional(),
  theme: z.strictObject({
    defaultMode: z.enum(["light", "dark", "system"]).default("system"),
    primary: z.string().optional(),
    secondary: z.string().optional(),
  }).default({ defaultMode: "system" }),
  api: z.strictObject({
    label: z.string().default("API Reference"),
    path: z.string().default("/api"),
    models: z.array(z.string()),
  }).optional(),
})

/**
 * A labelled link.
 *
 * @public
 */
export interface DocsLink {
  label: string
  href: string
}

/**
 * The validated site configuration. `root`, `content` and `outDir` are absolute.
 *
 * @public
 */
export interface DocsConfig {
  root: string
  title: string
  description: string
  /** Path the site is hosted under, with leading and trailing slashes. */
  base: string
  content: string
  outDir: string
  exclude: string[]
  nav?: NavItemConfig[]
  header: { links: DocsLink[] }
  footer?: { text: string }
  hero?: { title?: string; tagline: string; actions: DocsLink[] }
  theme: { defaultMode: "light" | "dark" | "system"; primary?: string; secondary?: string }
  api?: { label: string; path: string; models: string[] }
}

/**
 * Options for {@link loadDocsConfig}.
 *
 * @public
 */
export interface LoadDocsConfigOptions {
  /** Path of the YAML config file. It may be omitted when `content` is given. */
  configFile?: string
  /** Overrides the content directory. */
  content?: string
}

/**
 * Loads `docs.config.yaml` with Configly. Relative paths in the file are
 * resolved against the file's directory.
 *
 * @public
 */
export async function loadDocsConfig(options: LoadDocsConfigOptions = {}): Promise<DocsConfig> {
  const configFile = resolve(options.configFile ?? "docs.config.yaml")
  const optional = options.configFile === undefined && options.content !== undefined
  const raw = await loadConfig({ configFiles: [optional ? { optional: configFile } : configFile] })
  const result = configSchema.safeParse(raw)
  if (!result.success) throw new Error(`Invalid config ${configFile}:\n${z.prettifyError(result.error)}`)
  const config = result.data
  const root = dirname(configFile)

  return {
    ...config,
    root,
    content: options.content ? resolve(options.content) : resolve(root, config.content),
    outDir: resolve(root, config.outDir),
  }
}
