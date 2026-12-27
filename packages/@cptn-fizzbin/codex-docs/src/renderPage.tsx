import createCache from "@emotion/cache"
import { CacheProvider } from "@emotion/react"
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript"
import type { ComponentType } from "react"
import { renderToStaticMarkup, renderToString } from "react-dom/server"

import { App } from "./components/app.tsx"
import { bannerScript } from "./components/banner.tsx"
import { COLOR_ATTRIBUTE } from "./theme/theme.ts"
import type { PageData, PageProps } from "./types.ts"

export interface Assets {
  script: string
  styles: string[]
}

export const escapeHtml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")

export function renderPage(
  page: PageData,
  assets: Assets,
  extraScript = "",
  Page?: ComponentType<PageProps>,
): string {
  const { html: article, ...data } = page
  const cache = createCache({ key: "deco" })
  // Collect styles here instead of emitting <style> tags between elements.
  cache.compat = true

  const body = renderToString(
    <CacheProvider value={cache}>
      <App data={data} article={article} Page={Page} />
    </CacheProvider>,
  )

  const names = Object.keys(cache.inserted)
  const css = names.map((name) => cache.inserted[name]).filter((rule) => typeof rule === "string").join("")
  const colorScript = renderToStaticMarkup(
    <InitColorSchemeScript attribute={COLOR_ATTRIBUTE} defaultMode={data.site.theme.defaultMode} />,
  )
  const json = JSON.stringify(data).replace(/</g, "\\u003c")
  const title = data.route === "/" ? data.site.title : `${data.title.replace(/`/g, "")} · ${data.site.title}`

  return `<!doctype html>
<html lang="en" suppressHydrationWarning>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${data.site.favicon ? `<link rel="icon" href="${escapeHtml(data.site.favicon)}">\n` : ""}${assets.styles.map((href) => `<link rel="stylesheet" href="${href}">`).join("\n")}
<style data-emotion="${cache.key} ${names.join(" ")}">${css}</style>
</head>
<body>
${data.site.banner ? `${bannerScript(data.site.base, data.site.banner.id)}\n` : ""}${colorScript}
<div id="root">${body}</div>
<script id="page-data" type="application/json">${json}</script>
<script type="module" src="${assets.script}"></script>
${extraScript}</body>
</html>
`
}
