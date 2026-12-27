import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { loadComponentPages } from "./components.ts"
import { createMarkdownRenderer } from "./markdown.ts"
import { inspectComponent } from "./renderComponent.tsx"

const NESTED = [
  "::::warning[Mind **this**]",
  "## Inside",
  "",
  ":::tip",
  "Inner text",
  ":::",
  "",
  "Still outer",
  "::::",
  "",
  "After",
].join("\n")

/** The structure of the HTML, without whitespace or styling classes. */
const compact = (html: string): string => html.replace(/>\s+</g, "><").replace(/ class="Mui[^"]*"/g, "")

const expectNested = (html: string): void => {
  expect(compact(html)).toMatch(new RegExp([
    "<div class=\"admonition admonition-warning\"><p class=\"admonition-title\">Mind <strong>this</strong></p>",
    "<h2 id=\"inside\"[^>]*>Inside</h2>",
    "<div class=\"admonition admonition-tip\"><p class=\"admonition-title\">Tip</p><p>Inner text</p></div>",
    "<p>Still outer</p></div><p>After</p>",
  ].join("")))
}

describe("admonitions in markdown", () => {
  const render = async (body: string) =>
    (await createMarkdownRenderer())(body, "T", { resolveUrl: (url) => `/to/${url}` })

  it.each(["note", "tip", "info", "warning", "danger"])("renders :::%s with a default title", async (type) => {
    const { html } = await render(`:::${type}\nBody\n:::`)
    const title = type.charAt(0).toUpperCase() + type.slice(1)

    expect(compact(html)).toContain(
      `<div class="admonition admonition-${type}"><p class="admonition-title">${title}</p><p>Body</p></div>`,
    )
  })

  it("nests longer fences around shorter ones", async () => {
    const result = await render(NESTED)

    expectNested(result.html)
    expect(result.headings.map((heading) => heading.id)).toEqual(["inside"])
    expect(result.text).toContain("Mind")
  })

  it("works inside lists and resolves links in titles", async () => {
    const { html } = await render("- item\n\n  :::note[See [a](a.md)]\n  Body\n  :::\n\nAfter")

    expect(compact(html)).toMatch(/<li>.*<div class="admonition admonition-note">.*href="\/to\/a\.md".*<\/div><\/li><\/ul><p>After<\/p>/s)
  })

  it("leaves other names and code blocks as written", async () => {
    const { html } = await render(":::custom\nBody\n:::\n\n```\n:::note\n```\n\n    :::note")

    expect(html).not.toContain("admonition")
    expect(html).toContain(":::custom")
  })
})

describe("admonitions in MDX", () => {
  let dir: string | undefined

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true })
  })

  const render = async (body: string): Promise<string> => {
    const temporary = resolve(import.meta.dirname, "../node_modules/.tmp")
    await mkdir(temporary, { recursive: true })
    dir = await mkdtemp(resolve(temporary, "test-"))
    await writeFile(resolve(dir, "a.mdx"), body)
    const [page] = await loadComponentPages({ root: dir, content: dir, base: "/" }, ["a.mdx"])

    return inspectComponent(page!.component!, { title: "T", route: "/a", base: "/" }, { defaultMode: "system" }).html
  }

  it("nests longer fences around shorter ones", async () => {
    expectNested(await render(NESTED))
  })

  it("leaves colons and other names as written", async () => {
    const html = await render("Use localhost:port and a::b.\n\n::leaf\n\n:::custom[x]\nBody\n:::")

    expect(html).not.toContain("admonition")
    expect(html).toContain("Use localhost:port and a::b.")
    expect(html).toContain("::leaf")
    expect(compact(html)).toContain("<p>:::custom[x]</p><p>Body</p><p>:::</p>")
  })
})
