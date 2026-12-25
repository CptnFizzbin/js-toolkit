import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { loadComponentPages } from "./components.ts"
import { findComponentFiles } from "./content.ts"
import { inspectComponent } from "./renderComponent.tsx"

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

  it("loads MDX pages with their front matter and source", async () => {
    await write("a.mdx", "---\norder: 2\n---\n# A\n")
    await write("_part.mdx", "Part")

    const [loaded, ...rest] = await load()

    expect(rest).toEqual([])
    expect([loaded?.file, loaded?.frontmatter.order, loaded?.body, typeof loaded?.component])
      .toEqual(["a.mdx", 2, "# A\n", "function"])
  })

  it("renders MDX headings, tables, code and resolved links", async () => {
    await write("_part.mdx", "Shared text")
    await write("a.mdx", [
      "import Part from './_part.mdx'",
      "",
      "## Twice",
      "## Twice {1 + 1}",
      "",
      "| a |",
      "|---|",
      "| [other](./b.md) |",
      "",
      "```ts",
      "const a = 1",
      "```",
      "",
      "<Part />",
    ].join("\n"))
    const [loaded] = await load()
    const asked: string[] = []

    const result = inspectComponent(
      loaded!.component!,
      { title: "Given title", route: "/a", base: "/" },
      { defaultMode: "system" },
      (url) => {
        asked.push(url)
        return url
      },
    )

    expect(result.headings.map(({ id }) => id)).toEqual(["twice", "twice-1"])
    expect(result.text).toContain("Twice 2")
    expect(result.text).toContain("Given title")
    expect(result.text).toContain("Shared text")
    expect(asked).toEqual(["./b.md"])
  })

  it("validates the config", async () => {
    await write("a.tsx", page("{ config: { order: 'first' }, render: () => null }"))

    await expect(load()).rejects.toThrow("a.tsx")
  })
})
