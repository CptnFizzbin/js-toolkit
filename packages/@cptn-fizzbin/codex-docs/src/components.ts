import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

import { build } from "vite"

import type { SourcePage } from "./content.ts"
import { createSourcePage } from "./content.ts"
import { validateFrontmatter } from "./frontmatter.ts"
import { mdxPlugin } from "./mdx.ts"
import { mdxPage } from "./mdxPage.tsx"
import { pageDefinition } from "./pageComponent.ts"

/** Packages that must have one copy, shared by the site and its page components. */
export const SHARED_PACKAGES = ["react", "react-dom", "@mui/material", "@emotion/react", "@emotion/styled"]

/**
 * Compiles component pages with Vite, so asset imports get the same URLs as in
 * the browser bundle, then imports them for server rendering.
 */
export async function loadComponentPages(
  options: { root: string; content: string; base: string },
  files: string[],
): Promise<SourcePage[]> {
  if (files.length === 0) return []

  // Inside the project, so the compiled modules resolve its node_modules.
  const temporary = resolve(options.root, "node_modules/.tmp")
  await mkdir(temporary, { recursive: true })
  const outDir = await mkdtemp(resolve(temporary, "codex-ssr-"))

  try {
    await build({
      configFile: false,
      root: options.content,
      base: `${options.base}assets/`,
      logLevel: "warn",
      publicDir: false,
      plugins: [mdxPlugin()],
      oxc: { jsx: { runtime: "automatic" } },
      resolve: { dedupe: SHARED_PACKAGES },
      build: {
        ssr: true,
        outDir,
        emptyOutDir: true,
        assetsDir: ".",
        rollupOptions: {
          // Loading the highlighter makes the MDX plugin look slow.
          checks: { pluginTimings: false },
          input: Object.fromEntries(files.map((file, index) => [`page${index}`, resolve(options.content, file)])),
          output: { entryFileNames: "[name].mjs", chunkFileNames: "[name]-[hash].mjs" },
        },
      },
    })

    const pages: SourcePage[] = []
    for (const [index, file] of files.entries()) {
      const module: unknown = await import(pathToFileURL(resolve(outDir, `page${index}.mjs`)).href)
      if (file.endsWith(".mdx")) {
        // Front matter and the title come from the source, as for markdown.
        const source = createSourcePage(file, await readFile(resolve(options.content, file), "utf8"))
        const content = (module as { default: Parameters<typeof mdxPage>[0] }).default
        pages.push({ ...source, component: mdxPage(content).render })
        continue
      }

      const page = pageDefinition(module)
      if (!page) {
        throw new Error(`${file} must default export createPage(...). Prefix helper files with "_".`)
      }

      pages.push({ file, frontmatter: validateFrontmatter(page.config, file), body: "", component: page.render })
    }

    return pages
  } finally {
    await rm(outDir, { recursive: true, force: true })
  }
}
