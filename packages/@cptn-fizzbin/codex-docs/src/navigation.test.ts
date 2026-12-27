import { describe, expect, it } from "vitest"

import { createSourcePage } from "./content.ts"
import type { NavNode } from "./navigation.ts"
import { buildSite, findTrail } from "./navigation.ts"

const sources = (files: Record<string, string>) =>
  new Map(Object.entries(files).map(([file, source]) => [file, createSourcePage(file, source)]))

const routes = (site: ReturnType<typeof buildSite>) =>
  Object.fromEntries(site.pages.map((page) => [page.file, page.route]))

const outline = (nodes: NavNode[]): unknown[] =>
  nodes.map((node) => node.children.length > 0 ? [node.label, outline(node.children)] : node.label)

describe("buildSite", () => {
  const files = {
    "index.md": "# Home",
    "guides/index.md": "# Guides",
    "guides/b-second.md": "# Second",
    "guides/a-first.md": "# First",
    "guides/deep/topic.md": "no heading",
  }

  it("builds routes and navigation from the folder structure", () => {
    const site = buildSite(sources(files), ["."])

    expect(routes(site)).toEqual({
      "index.md": "/",
      "guides/index.md": "/guides",
      "guides/a-first.md": "/guides/a-first",
      "guides/b-second.md": "/guides/b-second",
      "guides/deep/topic.md": "/guides/deep/topic",
    })
    expect(outline(site.nav)).toEqual(["Home", ["Guides", ["First", "Second", ["Deep", ["Topic"]]]]])
  })

  it("lets the config override the folder structure", () => {
    const site = buildSite(sources(files), [
      { page: "index.md", label: "Start" },
      { directory: "guides", label: "Manual", path: "/manual" },
    ])

    expect(routes(site)["guides/a-first.md"]).toBe("/manual/a-first")
    expect(outline(site.nav)).toEqual(["Start", ["Manual", ["First", "Second", ["Deep", ["Topic"]]]]])
  })

  it("lets front matter override the config", () => {
    const site = buildSite(
      sources({ "a.md": "---\nname: renamed\ntitle: New title\nnavLabel: Short\n---\n# Old", "b.md": "---\npath: /elsewhere/b\n---\n# B" }),
      [{ label: "Group", items: [{ page: "a.md", name: "ignored", title: "Ignored", label: "Ignored" }, { page: "b.md", path: "also-ignored" }] }],
    )

    expect(site.pages.map(({ route, title, navLabel }) => ({ route, title, navLabel }))).toEqual([
      { route: "/group/renamed", title: "New title", navLabel: "Short" },
      { route: "/elsewhere/b", title: "B", navLabel: "B" },
    ])
    expect(outline(site.nav)).toEqual([["Group", ["Short"]], ["Elsewhere", ["B"]]])
  })

  it("moves a whole directory with its index front matter", () => {
    const site = buildSite(
      sources({ "guides/index.md": "---\npath: /learn\nnavLabel: Learn\n---\n# Guides", "guides/one.md": "# One" }),
      [{ directory: "guides", path: "/ignored", label: "Ignored" }],
    )

    expect(routes(site)).toEqual({ "guides/index.md": "/learn", "guides/one.md": "/learn/one" })
    expect(outline(site.nav)).toEqual([["Learn", ["One"]]])
  })

  it("sorts a directory by order", () => {
    const site = buildSite(sources({ "a.md": "# A", "z.md": "---\norder: 1\n---\n# Z" }), ["."])

    expect(outline(site.nav)).toEqual(["Z", "A"])
  })

  it("leaves explicitly listed pages out of directories", () => {
    const site = buildSite(sources({ "a.md": "# A", "b.md": "# B" }), [".", "b.md"])

    expect(outline(site.nav)).toEqual(["A", "B"])
  })

  it("rejects two pages with the same route", () => {
    expect(() => buildSite(sources({ "a.md": "# A", "b.md": "---\nname: a\n---\n# B" }), ["."]))
      .toThrow("resolve to \"/a\"")
  })
})

describe("findTrail", () => {
  const page = { label: "Scopes", path: "/di/scopes", hasPage: true, children: [] }
  const nav = [{ label: "Frameworks", path: "/", hasPage: false, children: [page] }]

  it("returns the nodes down to the route", () => {
    expect(findTrail(nav, "/di/scopes").map((node) => node.label)).toEqual(["Frameworks", "Scopes"])
  })

  it("returns nothing for a route that is not in the navigation", () => {
    expect(findTrail(nav, "/missing")).toEqual([])
  })
})
