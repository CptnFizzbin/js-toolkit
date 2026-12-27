import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { loadDocsConfig } from "./config.ts"

describe("loadDocsConfig", () => {
  let dir: string | undefined

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true })
  })

  it("resolves paths against the config file and normalizes the base", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await mkdir(resolve(dir, "pages"))
    await writeFile(resolve(dir, "docs.config.yaml"), "paths:\n  /: ./pages/\nbase: project\n")

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.content).toBe(resolve(dir, "pages"))
    expect(config.outDir).toBe(resolve(dir, "build/docs"))
    expect(config.base).toBe("/project/")
  })

  it("expands path prefixes in nav and api models", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), [
      "paths:",
      "  ~package/: ./packages/@scope/",
      "nav:",
      "  - /index.md",
      "  - label: Utilities",
      "    items:",
      "      - page: ~package/json/README.md",
      "      - directory: ~package/",
      "  - guides",
      "api:",
      "  models: [\"~package/*/package.api.json\"]",
    ].join("\n"))

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.content).toBe(resolve(dir, "docs"))
    expect(config.paths["~package/"]).toBe(resolve(dir, "packages/@scope"))
    expect(config.nav).toEqual([
      "index.md",
      {
        label: "Utilities",
        items: [{ page: "../packages/@scope/json/README.md" }, { directory: "../packages/@scope" }],
      },
      "guides",
    ])
    expect(config.api?.models).toEqual(["packages/@scope/*/package.api.json"])
  })

  it("reads the server and footer settings", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "server:\n  port: 3010\nfooter:\n  license: MPL-2.0\n")

    const config = await loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })

    expect(config.server).toEqual({ port: 3010, host: "localhost" })
    expect(config.footer).toEqual({ license: "MPL-2.0" })
  })

  it("rejects a path prefix without a trailing slash", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "paths:\n  ~package: ./packages\n")

    await expect(loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })).rejects.toThrow("Invalid config")
  })

  it("rejects unknown keys", async () => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), "titel: typo\n")

    await expect(loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })).rejects.toThrow("titel")
  })

  const load = async (yaml: string) => {
    dir = await mkdtemp(resolve(tmpdir(), "codex-"))
    await writeFile(resolve(dir, "docs.config.yaml"), yaml)
    return loadDocsConfig({ configFile: resolve(dir, "docs.config.yaml") })
  }

  it("reads the header groups, banner, files and palettes", async () => {
    const config = await load([
      "header:",
      "  links:",
      "    - { label: A, href: /a }",
      "    - { label: More, items: [{ label: B, href: /b }] }",
      "banner: { id: 2, text: News }",
      "editUrl: https://example.com/edit/main",
      "favicon: img/icon.svg",
      "staticDir: ./public",
      "theme:",
      "  light: { background: { default: \"#fff\" }, text: { primary: \"#000\" } }",
      "  dark: { primary: \"#abc\" }",
    ].join("\n"))

    expect(config.header.links).toEqual([
      { label: "A", href: "/a" },
      { label: "More", items: [{ label: "B", href: "/b" }] },
    ])
    expect(config.banner).toEqual({ id: "2", text: "News" })
    expect(config.editUrl).toBe("https://example.com/edit/main/")
    expect(config.favicon).toBe(resolve(dir!, "img/icon.svg"))
    expect(config.staticDir).toBe(resolve(dir!, "public"))
    expect(config.theme.light).toEqual({ background: { default: "#fff" }, text: { primary: "#000" } })
    expect(config.theme.dark).toEqual({ primary: "#abc" })
  })

  it.each([
    "header: { links: [{ label: Empty, items: [] }] }",
    "header: { links: [{ label: Nested, items: [{ label: A, items: [] }] }] }",
    "banner: { text: No id }",
    "editUrl: not-a-url",
    "theme: { light: { accent: \"#000\" } }",
  ])("rejects %s", async (yaml) => {
    await expect(load(yaml)).rejects.toThrow("Invalid config")
  })
})
