import { describe, expect, it } from "vitest"

import { createMarkdownRenderer } from "./markdown.ts"

const resolveUrl = (url: string) => `/resolved/${url}`

describe("createMarkdownRenderer", () => {
  it("rewrites relative links and leaves others alone", async () => {
    const render = await createMarkdownRenderer()
    const { html } = await render("[a](a.md) [b](https://example.com) [c](#c)", "T", { resolveUrl })

    expect(html).toContain("href=\"/resolved/a.md\"")
    expect(html).toContain("href=\"https://example.com\"")
    expect(html).toContain("href=\"#c\"")
  })

  it("replaces the heading with an overridden title", async () => {
    const render = await createMarkdownRenderer()

    expect((await render("# Old", "New", { resolveUrl })).html).toContain(">New</h1>")
    expect((await render("Text", "Added", { resolveUrl })).html).toContain("<h1>Added</h1>")
  })
})

describe("mermaid blocks", () => {
  it("are left as escaped source for the browser to draw", async () => {
    const render = await createMarkdownRenderer()
    const { html } = await render("```mermaid\nflowchart LR\n  a --> b\n```", "T", { resolveUrl })

    expect(html).toContain("<pre class=\"mermaid\">flowchart LR\n  a --&gt; b\n</pre>")
  })
})
