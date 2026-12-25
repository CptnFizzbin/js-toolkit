import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"

import { build } from "vite"

import { SHARED_PACKAGES } from "./components.ts"
import { mdxPlugin } from "./mdx.ts"
import type { Assets } from "./renderPage.tsx"

/** The source file beside this one, or its built form. */
const sibling = (source: string, built: string): string => {
  const path = resolve(import.meta.dirname, source)
  return existsSync(path) ? path : resolve(import.meta.dirname, built)
}

const VIRTUAL_PAGES = "virtual:codex-pages"

/** A string literal for generated code. `JSON.stringify` leaves some of these raw. */
const stringLiteral = (value: string): string =>
  JSON.stringify(value).replace(/[<>\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`)

/**
 * Bundles the browser entry, with fonts and component pages, into
 * `<outDir>/assets`. `components` maps each content file to its absolute path.
 */
export async function bundleClient(outDir: string, base: string, components: Map<string, string>): Promise<Assets> {
  const entry = sibling("client.tsx", "client.mjs")
  const mdxPage = sibling("mdxPage.tsx", "mdxPage.mjs")
  const assetsDir = resolve(outDir, "assets")

  await build({
    configFile: false,
    root: resolve(import.meta.dirname, ".."),
    base: `${base}assets/`,
    logLevel: "warn",
    publicDir: false,
    oxc: { jsx: { runtime: "automatic" } },
    resolve: { dedupe: SHARED_PACKAGES },
    plugins: [mdxPlugin(), {
      name: "codex-pages",
      resolveId: (id) => id === VIRTUAL_PAGES ? `\0${VIRTUAL_PAGES}` : undefined,
      load: (id) => {
        if (id !== `\0${VIRTUAL_PAGES}`) return undefined
        const loaders = [...components].map(([file, path]) => {
          const wrap = file.endsWith(".mdx") ? ".then((module) => ({ default: mdxPage(module.default) }))" : ""
          return `[${stringLiteral(file)}]: () => import(${stringLiteral(path)})${wrap}`
        })
        return `import { mdxPage } from ${stringLiteral(mdxPage)}\nexport default {${loaders.join(",")}}`
      },
    }],
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: assetsDir,
      emptyOutDir: true,
      manifest: true,
      assetsDir: ".",
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        checks: { pluginTimings: false },
        input: entry,
        onwarn: (warning, warn) => {
          // MUI's "use client" directives mean nothing to a client-only bundle.
          if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning)
        },
      },
    },
  })

  const manifest = JSON.parse(await readFile(resolve(assetsDir, ".vite/manifest.json"), "utf8")) as
    Record<string, { file: string; css?: string[]; isEntry?: boolean }>
  const chunk = Object.values(manifest).find((item) => item.isEntry)
  if (!chunk) throw new Error("The client bundle has no entry chunk")

  return {
    script: `${base}assets/${chunk.file}`,
    // Every chunk's CSS, so component pages are styled before their script runs.
    styles: [...new Set(Object.values(manifest).flatMap((item) => item.css ?? []))]
      .map((file) => `${base}assets/${file}`),
  }
}
