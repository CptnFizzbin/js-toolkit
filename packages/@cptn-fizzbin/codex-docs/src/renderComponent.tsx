import createCache from "@emotion/cache"
import { CacheProvider } from "@emotion/react"
import { ThemeProvider } from "@mui/material/styles"
import type { ComponentType } from "react"
import { renderToStaticMarkup } from "react-dom/server"

import type { DocsConfig } from "./config.ts"
import type { Heading } from "./markdown.ts"
import { createDecoTheme } from "./theme/theme.ts"
import type { PageProps } from "./types.ts"

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#x27;": "'" }

const textOf = (html: string): string =>
  html.split(/<[^>]*>/).join(" ")
    .replace(/&(?:amp|lt|gt|quot|#x27);/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, " ")
    .trim()

/** Renders a component page on its own to find its headings and searchable text. */
export function inspectComponent(
  Page: ComponentType<PageProps>,
  props: PageProps,
  theme: DocsConfig["theme"],
): { headings: Heading[]; text: string } {
  const cache = createCache({ key: "deco" })
  cache.compat = true

  const html = renderToStaticMarkup(
    <CacheProvider value={cache}>
      <ThemeProvider theme={createDecoTheme(theme)}>
        <Page {...props} />
      </ThemeProvider>
    </CacheProvider>,
  )

  const headings = [...html.matchAll(/<h([1-4])\b[^>]*?\sid="([^"]+)"[^>]*>(.*?)<\/h\1>/gs)]
    .map((match) => ({ level: Number(match[1]), id: match[2] ?? "", text: textOf(match[3] ?? "") }))

  return { headings, text: textOf(html) }
}
