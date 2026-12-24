import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"

import { build } from "vite"

import type { Assets } from "./renderPage.tsx"

/** Bundles the browser entry, with fonts, into `<outDir>/assets`. */
export async function bundleClient(outDir: string, base: string): Promise<Assets> {
  const source = resolve(import.meta.dirname, "client.tsx")
  const entry = existsSync(source) ? source : resolve(import.meta.dirname, "client.mjs")
  const assetsDir = resolve(outDir, "assets")

  await build({
    configFile: false,
    root: resolve(import.meta.dirname, ".."),
    base: `${base}assets/`,
    logLevel: "warn",
    publicDir: false,
    oxc: { jsx: { runtime: "automatic" } },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      outDir: assetsDir,
      emptyOutDir: true,
      manifest: true,
      assetsDir: ".",
      chunkSizeWarningLimit: 900,
      rollupOptions: {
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
    styles: (chunk.css ?? []).map((file) => `${base}assets/${file}`),
  }
}
