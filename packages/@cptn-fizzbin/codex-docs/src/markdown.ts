import MarkdownIt from "markdown-it"
import anchor from "markdown-it-anchor"
import { bundledLanguages, createHighlighter } from "shiki"

import { markdownAdmonitions } from "./admonitions.ts"
import { slugify } from "./navigation.ts"

export interface Heading {
  level: number
  id: string
  text: string
}

export interface RenderedMarkdown {
  html: string
  headings: Heading[]
  /** Plain text for the search index. */
  text: string
}

export interface MarkdownOptions {
  /** Maps a relative link or image target to the URL to publish. */
  resolveUrl: (url: string, kind: "link" | "image") => string
}

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i

// From a throwaway instance: the renderer's own can't be used in its options.
const { escapeHtml } = new MarkdownIt().utils

export async function createMarkdownRenderer() {
  const highlighter = await createHighlighter({ themes: ["light-plus", "dark-plus"], langs: [] })

  return async (body: string, title: string, options: MarkdownOptions): Promise<RenderedMarkdown> => {
    const headings: Heading[] = []
    const md = new MarkdownIt({
      html: true,
      linkify: false,
      highlight: (code, lang) => {
        // Drawn in the browser. Without scripts, the source stays readable.
        if (lang === "mermaid") return `<pre class="mermaid">${escapeHtml(code)}</pre>`

        const known = highlighter.getLoadedLanguages().includes(lang)
        return highlighter.codeToHtml(code.replace(/\n$/, ""), {
          lang: known ? lang : "text",
          themes: { light: "light-plus", dark: "dark-plus" },
          defaultColor: false,
        })
      },
    }).use(markdownAdmonitions).use(anchor, {
      slugify,
      tabIndex: false,
      callback: (token, info) => {
        headings.push({ level: Number(token.tag.slice(1)), id: info.slug, text: info.title })
      },
    })

    const tokens = md.parse(body, {})

    for (const token of tokens) {
      const lang = token.type === "fence" ? token.info.trim().split(/\s+/)[0] : undefined
      if (lang && lang in bundledLanguages) {
        await highlighter.loadLanguage(lang as keyof typeof bundledLanguages)
      }
    }

    // Parse again now that the languages are loaded, collecting headings once.
    headings.length = 0
    const env = {}
    const parsed = md.parse(body, env)

    const h1 = parsed.findIndex((token) => token.type === "heading_open" && token.tag === "h1")
    const inline = parsed[h1 + 1]
    if (h1 !== -1 && inline?.children) {
      // Keep the author's formatting unless the title was overridden.
      const written = inline.content.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "")
      if (written !== title) inline.children = md.parseInline(title, {})[0]?.children ?? inline.children
    }

    const rewrite = (list: typeof parsed): void => {
      for (const token of list) {
        const kind = token.type === "link_open" ? "link" : token.type === "image" ? "image" : undefined
        if (kind) {
          const attr = kind === "link" ? "href" : "src"
          const url = String(token.attrGet(attr) ?? "")
          if (url && !EXTERNAL.test(url)) token.attrSet(attr, options.resolveUrl(url, kind))
        }
        if (token.children) rewrite(token.children)
      }
    }
    rewrite(parsed)

    let html = md.renderer.render(parsed, md.options, env)
    if (h1 === -1) html = `<h1>${md.utils.escapeHtml(title)}</h1>\n${html}`

    const text = parsed
      .filter((token) => token.type === "inline")
      .flatMap((token) => token.children ?? [])
      .filter((token) => token.type === "text" || token.type === "code_inline")
      .map((token) => token.content)
      .join(" ")

    return { html, headings, text }
  }
}
