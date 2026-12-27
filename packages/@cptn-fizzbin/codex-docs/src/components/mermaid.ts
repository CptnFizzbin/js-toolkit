import type { RefObject } from "react"
import { useEffect } from "react"

import { COLOR_ATTRIBUTE } from "#/theme/theme.ts"

/**
 * Draws the `pre.mermaid` blocks under `ref` as diagrams, and draws them again
 * when the colour mode changes. Mermaid is only downloaded by pages that use it.
 */
export function useMermaid(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const blocks = [...ref.current?.querySelectorAll<HTMLElement>("pre.mermaid") ?? []]
    if (blocks.length === 0) return undefined

    // Kept, because drawing replaces the block's content.
    const sources = blocks.map((block) => block.textContent)
    const root = document.documentElement
    let latest = 0

    const draw = async (): Promise<void> => {
      const run = ++latest
      const { default: mermaid } = await import("mermaid")
      const dark = root.getAttribute(COLOR_ATTRIBUTE) === "dark"
      mermaid.initialize({ startOnLoad: false, suppressErrorRendering: true, theme: dark ? "dark" : "neutral" })

      for (const [index, block] of blocks.entries()) {
        try {
          const { svg } = await mermaid.render(`mermaid-${run}-${index}`, sources[index]!)
          if (run !== latest) return

          block.innerHTML = svg
          block.dataset.rendered = "true"
        } catch (error) {
          // The source stays on the page, with the reason on hover.
          block.title = String(error)
        }
      }
    }

    void draw()
    const observer = new MutationObserver(() => void draw())
    observer.observe(root, { attributeFilter: [COLOR_ATTRIBUTE] })

    return () => {
      latest++
      observer.disconnect()
    }
  }, [ref])
}
