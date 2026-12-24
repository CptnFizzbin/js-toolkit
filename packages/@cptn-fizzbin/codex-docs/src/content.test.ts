import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { readExternalContent } from "./content.ts"
import { buildSite } from "./navigation.ts"

describe("markdown outside the content directory", () => {
  let root: string

  const file = async (path: string, source: string) => {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), source)
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "codex-external-"))
    await file("docs/index.md", "# Home")
    await file("packages/json/README.md", "# JSON")
    await file("guides/setup.md", "# Setup")
  })

  afterEach(() => rm(root, { recursive: true, force: true }))

  it("reads the pages and directories that nav names", async () => {
    const items = [
      { label: "Utilities", items: [{ page: "../packages/json/README.md" }] },
      "../guides/",
      "../missing.md",
      "index.md",
    ]

    const sources = await readExternalContent(join(root, "docs"), items, [])

    expect([...sources.keys()]).toEqual(["../packages/json/README.md", "../guides/setup.md"])
  })

  it("names a README after its folder and keeps it out of the content directory's listing", async () => {
    const items = [".", { label: "Utilities", items: [{ page: "../packages/json/README.md" }] }, "../guides"]
    const sources = await readExternalContent(join(root, "docs"), items, [])

    const site = buildSite(sources, items.slice(1))

    expect(site.pages.map((page) => page.route)).toEqual(["/utilities/json", "/guides/setup"])
    expect(() => buildSite(sources, ["."])).toThrow("no pages")
  })
})
