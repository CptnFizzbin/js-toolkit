import { dirname, posix, relative, resolve, sep } from "node:path"

import { loadConfig } from "@cptn-fizzbin/configly"
import { z } from "zod"

/**
 * One entry of the `nav` list in `docs.config.yaml`. A plain string is a
 * page (`.md`, `.mdx`, `.tsx` or `.jsx`) or a directory, relative to the content directory
 * or starting with a prefix from `paths`. Markdown may be outside the content
 * directory, such as `~package/json/README.md`.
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
  paths: z.record(z.string().endsWith("/", "A path prefix must end with \"/\""), z.string()).default({}),
  outDir: z.string().default("build/docs"),
  exclude: z.array(z.string()).default([]),
  server: z.strictObject({
    port: z.coerce.number().int().min(0).max(65535).default(4321),
    host: z.string().default("localhost"),
  }).prefault({}),
  nav: z.array(navItemSchema).optional(),
  header: z.strictObject({ links: z.array(linkSchema).default([]) }).default({ links: [] }),
  footer: z.strictObject({ license: z.string().optional(), copyright: z.string().optional() }).optional(),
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

/** Expands the longest prefix of `paths` that `value` starts with. */
function expandPath(value: string, paths: Record<string, string>): string | undefined {
  const prefix = Object.keys(paths).filter((key) => value.startsWith(key)).sort((a, b) => b.length - a.length)[0]

  return prefix === undefined ? undefined : resolve(paths[prefix]!, `./${value.slice(prefix.length)}`)
}

/** Rewrites every prefixed `page` and `directory` of `nav` with `expand`. */
function expandNav(items: NavItemConfig[], expand: (value: string) => string): NavItemConfig[] {
  return items.map((item) => {
    if (typeof item === "string") return expand(item)
    if ("page" in item) return { ...item, page: expand(item.page) }
    if ("directory" in item) return { ...item, directory: expand(item.directory) }
    if ("items" in item) return { ...item, items: expandNav(item.items, expand) }
    return item
  })
}

/**
 * The validated site configuration. `root`, `content`, `outDir` and the targets
 * of `paths` are absolute. Prefixes in `nav` and `api.models` are already expanded.
 *
 * @public
 */
export interface DocsConfig {
  root: string
  title: string
  description: string
  /** Path the site is hosted under, with leading and trailing slashes. */
  base: string
  /** The markdown directory, which is `paths["/"]`. */
  content: string
  /** Path prefixes and the directories they stand for. */
  paths: Record<string, string>
  outDir: string
  exclude: string[]
  nav?: NavItemConfig[]
  header: { links: DocsLink[] }
  footer?: { license?: string; copyright?: string }
  server: { port: number; host: string }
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
  /** Overrides the content directory, `paths["/"]`. */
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
  const paths = Object.fromEntries(
    Object.entries({ "/": "docs", ...config.paths }).map(([prefix, target]) => [prefix, resolve(root, target)]),
  )
  if (options.content) paths["/"] = resolve(options.content)
  const content = paths["/"]!

  // `nav` is relative to the content directory and `api.models` to the config file.
  const relativeTo = (from: string) => (value: string): string => {
    const target = expandPath(value, paths)

    return target === undefined ? value : relative(from, target).split(sep).join(posix.sep) || "."
  }

  return {
    ...config,
    root,
    paths,
    content,
    outDir: resolve(root, config.outDir),
    nav: config.nav && expandNav(config.nav, relativeTo(content)),
    api: config.api && { ...config.api, models: config.api.models.map(relativeTo(root)) },
  }
}
