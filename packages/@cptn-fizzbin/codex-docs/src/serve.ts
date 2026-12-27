import type { FSWatcher } from "node:fs"
import { existsSync, watch } from "node:fs"
import { readFile, stat } from "node:fs/promises"
import type { ServerResponse } from "node:http"
import { createServer } from "node:http"
import { basename, dirname, extname, resolve, sep } from "node:path"

import { buildDocs } from "./build.ts"
import type { LoadDocsConfigOptions } from "./config.ts"
import { loadDocsConfig } from "./config.ts"
import { findExternalEntries } from "./content.ts"
import { log, warn } from "./log.ts"

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
}

const RELOAD = "<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>\n"

/** Builds the site, serves it, and rebuilds when the config or content changes. */
export async function serveDocs(options: LoadDocsConfigOptions, portOverride?: number): Promise<void> {
  let config = await loadDocsConfig(options)
  let result = await buildDocs(config, { extraScript: RELOAD })
  result.warnings.forEach((warning) => warn(`warning: ${warning}`))
  const clients = new Set<ServerResponse>()

  const server = createServer((request, response) => {
    void (async () => {
      if (request.url === "/__reload") {
        response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
        response.write("\n")
        clients.add(response)
        request.on("close", () => clients.delete(response))
        return
      }

      const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname)
      if (!path.startsWith(config.base)) {
        response.writeHead(302, { location: config.base }).end()
        return
      }

      let file = resolve(config.outDir, `./${path.slice(config.base.length)}`)
      if (file !== config.outDir && !file.startsWith(`${config.outDir}${sep}`)) {
        response.writeHead(403).end()
        return
      }

      let status = 200
      const info = await stat(file).catch(() => undefined)
      if (info?.isDirectory()) file = resolve(file, "index.html")
      let data = await readFile(file).catch(() => undefined)
      if (!data) {
        status = 404
        file = resolve(config.outDir, "404.html")
        data = await readFile(file)
      }
      response.writeHead(status, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(data)
    })().catch(() => response.writeHead(500).end())
  })

  let timer: NodeJS.Timeout | undefined
  let queue = Promise.resolve()
  // Markdown edits reuse the browser bundle; anything else may change it.
  let rebundle = false
  const rebuild = (changed: string | null): void => {
    rebundle ||= !changed?.endsWith(".md")
    clearTimeout(timer)
    timer = setTimeout(() => {
      queue = queue.then(async () => {
        try {
          config = await loadDocsConfig(options)
          const assets = rebundle ? undefined : result.assets
          rebundle = false
          result = await buildDocs(config, { assets, extraScript: RELOAD })
          result.warnings.forEach((warning) => warn(`warning: ${warning}`))
          watchExternal()
          watchAssets()
          clients.forEach((client) => client.write("data: reload\n\n"))
          log("Rebuilt")
        } catch (error) {
          warn(error instanceof Error ? error.message : String(error))
        }
      })
    }, 200)
  }

  // Pages outside the content directory, which `nav` can change between builds.
  let external: FSWatcher[] = []
  const watchExternal = (): void => {
    external.forEach((watcher) => watcher.close())
    const { pages, directories } = findExternalEntries(config.nav ?? [])
    const watched = new Map(pages.map((page) => [resolve(config.content, dirname(page)), false]))
    for (const directory of directories) watched.set(resolve(config.content, directory), true)
    external = [...watched]
      .filter(([folder]) => existsSync(folder))
      .map(([folder, recursive]) => watch(folder, { recursive }, (_, name) => {
        if (name && /\.(?:md|png|jpe?g|gif|svg|webp)$/i.test(name)) rebuild(name)
      }))
  }

  // The static directory and favicon, which the config can move between builds.
  let assetWatchers: FSWatcher[] = []
  const watchAssets = (): void => {
    assetWatchers.forEach((watcher) => watcher.close())
    assetWatchers = []
    const { staticDir, favicon } = config
    if (staticDir && existsSync(staticDir)) {
      assetWatchers.push(watch(staticDir, { recursive: true }, () => rebuild(null)))
    }
    if (favicon && existsSync(dirname(favicon))) {
      assetWatchers.push(watch(dirname(favicon), (_, name) => {
        if (name === basename(favicon)) rebuild(null)
      }))
    }
  }

  watchExternal()
  watchAssets()
  watch(config.content, { recursive: true }, (_, name) => rebuild(name))
  const configName = options.configFile ?? "docs.config.yaml"
  watch(config.root, (_, name) => {
    if (name && configName.endsWith(name)) rebuild(name)
  })

  const { host } = config.server
  const port = portOverride ?? config.server.port
  server.listen(port, host, () => log(`Serving on http://${host.includes(":") ? `[${host}]` : host}:${port}${config.base}`))
}
