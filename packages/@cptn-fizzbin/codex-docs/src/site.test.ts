import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { buildDocs } from "./build.ts"
import { loadDocsConfig } from "./config.ts"

/** Stands in for the browser bundle, which these tests do not need. */
const assets = { script: "/repo/assets/client.js", styles: [] }

describe("buildDocs", () => {
  let dir: string

  const write = async (file: string, source: string) => {
    await mkdir(dirname(resolve(dir, file)), { recursive: true })
    await writeFile(resolve(dir, file), source)
  }
  const read = (file: string) => readFile(resolve(dir, "site/build/docs", file), "utf8")

  const build = async (config: string) => {
    await write("site/docs.config.yaml", `base: /repo/\n${config}`)
    return buildDocs(await loadDocsConfig({ configFile: resolve(dir, "site/docs.config.yaml") }), { assets })
  }

  beforeEach(async () => {
    const temporary = resolve(import.meta.dirname, "../node_modules/.tmp")
    await mkdir(temporary, { recursive: true })
    dir = await mkdtemp(resolve(temporary, "test-"))
    await write("site/docs/index.md", "# Home\n\n## Start here")
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it("warns about broken anchors and root links, and accepts working ones", async () => {
    await write("site/static/files/a.txt", "a")
    await write("site/docs/guide.md", [
      "# Guide",
      "## Set it up",
      "## Café",
      "<a name=\"legacy\"></a>",
      "`<a href=\"#in-code\">`",
      "<!-- <a href=\"#in-comment\"> -->",
      "[ok](#set-it-up) [ok](#café) [ok](#legacy) [ok](#top) [ok](#)",
      "[ok](index.md#start-here) [ok](/) [ok](/#start-here) [ok](/guide/?q=1#set-it-up)",
      "[ok](/page#part) [ok](/files/a.txt) [ok](/search.json) [ok](page.mdx#part)",
      "[bad](#nope) [bad](index.md#nope) [bad](/missing) [bad](/guide#nope) [bad](/guide.md)",
      "![bad](/missing.png) <a href=\"#raw\">bad</a>",
    ].join("\n\n"))
    await write("site/docs/page.mdx", "# Page\n\n## Part\n\n[ok](#part) [bad](#gone) [bad](/absent)")

    const { warnings } = await build("staticDir: static\n")

    expect(warnings.sort()).toEqual([
      "guide.md: broken anchor \"#nope\"",
      "guide.md: broken anchor \"#raw\"",
      "guide.md: broken anchor \"/guide#nope\"",
      "guide.md: broken anchor \"index.md#nope\"",
      "guide.md: broken or unpublished link \"/guide.md\"",
      "guide.md: broken or unpublished link \"/missing\"",
      "guide.md: broken or unpublished link \"/missing.png\"",
      "page.mdx: broken anchor \"#gone\"",
      "page.mdx: broken or unpublished link \"/absent\"",
    ])
  })

  it("checks header and hero links", async () => {
    const { warnings } = await build([
      "header:",
      "  links:",
      "    - { label: ok, href: \"https://example.com/#x\" }",
      "    - { label: ok, href: /repo }",
      "    - label: Group",
      "      items:",
      "        - { label: ok, href: \"/repo/#start-here\" }",
      "        - { label: bad, href: /repo/missing/ }",
      "        - { label: bad, href: /elsewhere/ }",
      "        - { label: bad, href: guide/ }",
      "hero:",
      "  tagline: T",
      "  actions:",
      "    - { label: ok, href: \"#start-here\" }",
      "    - { label: bad, href: \"/repo/#nope\" }",
    ].join("\n"))

    expect(warnings.sort()).toEqual([
      "header: broken or unpublished link \"/repo/missing/\"",
      "header: link \"/elsewhere/\" is outside the site's base \"/repo/\"",
      "header: relative link \"guide/\" breaks on some pages; start it with \"/repo/\"",
      "hero: broken anchor \"/repo/#nope\"",
    ])
  })

  it("links each source page to its editor, but not API pages", async () => {
    await write("packages/a b/README.md", "# Package")
    await write("site/docs/page.mdx", "# Page")
    await write("site/api/a.api.json", await readFile(resolve(import.meta.dirname, "../package.api.json"), "utf8"))

    await build([
      "editUrl: https://github.com/me/repo/edit/main/site",
      "nav:",
      "  - index.md",
      "  - page.mdx",
      "  - \"../../packages/a b/README.md\"",
      "api:",
      "  models: [api/*.api.json]",
    ].join("\n"))

    const edit = "https://github.com/me/repo/edit/main/"
    expect(await read("index.html")).toContain(`href="${edit}site/docs/index.md"`)
    expect(await read("page/index.html")).toContain(`href="${edit}site/docs/page.mdx"`)
    expect(await read("a b/index.html")).toContain(`href="${edit}packages/a%20b/README.md"`)
    expect(await read("api/codex-docs/index.html")).not.toContain("Edit this page")
    expect(await read("404.html")).not.toContain("Edit this page")
  })

  it("copies the favicon and static files, and shows the banner", async () => {
    await write("site/icon.svg", "<svg/>")
    await write("site/public/CNAME", "example.com\n")
    await write("site/public/.well-known/security.txt", "hello")
    await write("site/public/index.html", "replaced")

    const { warnings } = await build("favicon: icon.svg\nstaticDir: public\nbanner: { id: v1, text: News }\n")

    expect(await read("CNAME")).toBe("example.com\n")
    expect(await read(".well-known/security.txt")).toBe("hello")
    expect(await read("_files/_favicon/icon.svg")).toBe("<svg/>")
    expect(warnings).toEqual(["Static file index.html was replaced by a generated file"])
    for (const file of ["index.html", "404.html"]) {
      const html = await read(file)
      expect(html).toContain("<link rel=\"icon\" href=\"/repo/_files/_favicon/icon.svg\">")
      expect(html).toContain("News")
      expect(html).toContain("codex-banner:/repo/:v1")
      expect(html).not.toContain(dir)
    }
  })

  it("warns about a missing favicon", async () => {
    const { warnings } = await build("favicon: nope.ico\n")

    expect(warnings).toEqual([expect.stringContaining("Missing favicon")])
    expect(await read("index.html")).not.toContain("rel=\"icon\"")
  })

  it("adds none of the optional parts by default", async () => {
    const { warnings } = await build("")
    const html = await read("index.html")

    expect(warnings).toEqual([])
    for (const absent of ["rel=\"icon\"", "Announcement", "codex-banner", "Edit this page"]) {
      expect(html).not.toContain(absent)
    }
  })
})
