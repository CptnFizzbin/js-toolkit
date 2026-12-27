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
