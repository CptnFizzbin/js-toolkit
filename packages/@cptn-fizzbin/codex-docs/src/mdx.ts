import mdx from "@mdx-js/rollup"
import rehypeShiki from "@shikijs/rehype"
import remarkFrontmatter from "remark-frontmatter"
import remarkGfm from "remark-gfm"

import { remarkAdmonitions } from "./admonitions.ts"
import { slugify } from "./navigation.ts"

/** The parts of an HTML syntax tree node used here. */
interface Node {
  type: string
  tagName?: string
  name?: string | null
  value?: string
  properties?: Record<string, unknown>
  children?: Node[]
}

// Expressions such as `{year}` have their source as `value`, so only text counts.
const textOf = (node: Node): string =>
  node.type === "text" ? node.value ?? "" : node.children?.map(textOf).join("") ?? ""

/**
 * Gives headings the same `id`s markdown pages have, and adds an empty `h1` to
 * pages without one for the page title to fill.
 */
function rehypeHeadings() {
  return (tree: Node, file: { path?: string }): void => {
    const used = new Set<string>()
    let hasTitle = false
    const walk = (node: Node): void => {
      const tag = node.type === "element" ? node.tagName : node.name
      if (tag === "h1") hasTitle = true
      if (node.type === "element" && node.properties && /^h[1-6]$/.test(node.tagName ?? "")) {
        const slug = slugify(textOf(node))
        if (slug && !node.properties.id) {
          let id = slug
          for (let count = 1; used.has(id); count++) id = `${slug}-${count}`
          node.properties.id = id
        }
        used.add(String(node.properties.id))
      }
      node.children?.forEach(walk)
    }
    walk(tree)

    // Files and folders starting with `_` are partials, which have no title.
    const partial = /[\\/]_/.test(file.path ?? "")
    if (!hasTitle && !partial) tree.children?.unshift({ type: "element", tagName: "h1", properties: {}, children: [] })
  }
}

/** The Vite plugin that compiles `.mdx` files into React components. */
export function mdxPlugin() {
  return {
    enforce: "pre" as const,
    ...mdx({
      include: /\.mdx(?:\?.*)?$/,
      remarkPlugins: [remarkFrontmatter, remarkGfm, remarkAdmonitions],
      rehypePlugins: [
        rehypeHeadings,
        [rehypeShiki, {
          themes: { light: "light-plus", dark: "dark-plus" },
          defaultColor: false,
          fallbackLanguage: "text",
          // Load only the languages a page uses.
          langs: [],
          lazy: true,
        }],
      ],
    }),
  }
}
