import type { ComponentProps, ComponentType, ReactNode } from "react"
import { createContext, isValidElement, useContext } from "react"

import { Prose } from "./components/article.tsx"
import type { PageDefinition } from "./createPage.ts"

/** Maps a relative link or image target to the URL to publish. */
export type ResolveUrl = (url: string, kind: "link" | "image") => string

/** How the links and images of the current MDX page are resolved. */
export const UrlContext = createContext<ResolveUrl>((url) => url)

/** Links with a scheme or host, and anchors, are published as written. */
export const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i

const textOf = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : ""
}

function MdxLink({ href, ...props }: ComponentProps<"a">) {
  const resolve = useContext(UrlContext)
  return <a {...props} href={href && !EXTERNAL_URL.test(href) ? resolve(href, "link") : href} />
}

function MdxImage({ src, alt, ...props }: ComponentProps<"img">) {
  const resolve = useContext(UrlContext)
  const url = typeof src === "string" && !EXTERNAL_URL.test(src) ? resolve(src, "image") : src
  return <img {...props} src={url} alt={alt} />
}

type Content = ComponentType<{ components?: Record<string, ComponentType<never>> }>

/** Makes a page from the component an `.mdx` file compiles to. */
export function mdxPage(Content: Content): PageDefinition {
  return {
    render: function MdxPage({ title }) {
      // The written heading keeps its formatting unless the title was overridden.
      const Title = ({ children, ...props }: ComponentProps<"h1">) =>
        <h1 {...props}>{textOf(children) === title.replace(/[`*]/g, "") ? children : title}</h1>

      return (
        <Prose>
          <Content components={{ a: MdxLink, img: MdxImage, h1: Title }} />
        </Prose>
      )
    },
  }
}
