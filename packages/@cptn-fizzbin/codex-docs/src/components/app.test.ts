// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, describe, expect, it } from "vitest"

import type { ClientData } from "#/types.ts"

import { App } from "./app.tsx"

const data: ClientData = {
  site: { title: "Site", base: "/", theme: { defaultMode: "light" }, header: { links: [] } },
  nav: [{ label: "Guide", path: "/guide", hasPage: true, children: [] }],
  route: "/",
  title: "Home",
  headings: [],
  sidebar: false,
}

afterEach(cleanup)

describe("a page without a sidebar", () => {
  it("opens the navigation in a drawer", () => {
    render(createElement(App, { data }))
    expect(screen.queryByRole("link", { name: "Guide" })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }))

    expect(screen.getByRole("link", { name: "Guide" }).getAttribute("href")).toBe("/guide/")
  })
})

describe("breadcrumbs", () => {
  it("links the sections that have pages and marks the current page", () => {
    const breadcrumbs = [{ label: "Frameworks" }, { label: "Nexus DI", url: "/nexus-di/" }, { label: "Scopes", url: "/nexus-di/scopes/" }]
    render(createElement(App, { data: { ...data, breadcrumbs } }))

    expect(screen.getByRole("link", { name: "Nexus DI" }).getAttribute("href")).toBe("/nexus-di/")
    expect(screen.queryByRole("link", { name: "Frameworks" })).toBeNull()
    expect(screen.getByText("Scopes").getAttribute("aria-current")).toBe("page")
  })
})
