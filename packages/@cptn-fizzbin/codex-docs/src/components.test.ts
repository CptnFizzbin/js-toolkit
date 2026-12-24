import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { loadComponentPages } from "./components.ts"
import { findComponentFiles } from "./content.ts"

describe("component pages", () => {
  let dir: string

  beforeEach(async () => {
    const temporary = resolve(import.meta.dirname, "../node_modules/.tmp")
    await mkdir(temporary, { recursive: true })
    dir = await mkdtemp(resolve(temporary, "test-"))
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  const write = async (file: string, source: string) => {
    await mkdir(resolve(dir, file, ".."), { recursive: true })
    await writeFile(resolve(dir, file), source)
  }

  const load = async () =>
    loadComponentPages({ root: dir, content: dir, base: "/" }, await findComponentFiles(dir, []))

  it("skips helpers and tests", async () => {
    await write("a.tsx", "")
    await write("_b.tsx", "")
    await write("_parts/c.tsx", "")
    await write("d.test.tsx", "")

    expect(await findComponentFiles(dir, [])).toEqual(["a.tsx"])
  })

  const createPage = JSON.stringify(resolve(import.meta.dirname, "createPage.ts"))
  const page = (definition: string) => `import { createPage } from ${createPage}\nexport default createPage(${definition})`

  it("loads pages made with createPage", async () => {
    await write("a.tsx", page("{ config: { title: 'A' }, render: () => <p>a</p> }"))
    await write("b.jsx", page("{ render: () => <p>b</p> }"))

    const pages = await load()

    expect(pages.map((loaded) => [loaded.file, loaded.frontmatter.title, typeof loaded.component])).toEqual([
      ["a.tsx", "A", "function"],
      ["b.jsx", undefined, "function"],
    ])
  })

  it("rejects a component that was not made with createPage", async () => {
    await write("a.tsx", "export default () => <p>a</p>")

    await expect(load()).rejects.toThrow("must default export createPage")
  })

  it("validates the config", async () => {
    await write("a.tsx", page("{ config: { order: 'first' }, render: () => null }"))

    await expect(load()).rejects.toThrow("a.tsx")
  })
})
