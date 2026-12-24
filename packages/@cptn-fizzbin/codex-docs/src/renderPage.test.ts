import { describe, expect, it } from "vitest"

import { renderPage } from "./renderPage.tsx"

describe("renderPage", () => {
  it("renders the article once, without repeating it in the page data", () => {
    const page = renderPage({
      site: { title: "Site", base: "/", header: { links: [] }, theme: { defaultMode: "system" } },
      nav: [],
      route: "/a",
      title: "<A>",
      html: "<p>unique-article-text</p>",
      headings: [],
    }, { script: "/client.js", styles: [] })

    expect(page.match(/unique-article-text/g)).toHaveLength(1)
    expect(page).toContain("<title>&lt;A> · Site</title>")
  })
})
