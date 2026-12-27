// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, describe, expect, it } from "vitest"

import { Banner, bannerScript } from "./banner.tsx"
import { HeaderLinks, HeaderMenu } from "./headerLinks.tsx"

const links = [
  { label: "Plain", href: "/plain/" },
  { label: "More", items: [{ label: "One", href: "/one/" }, { label: "Two", href: "/two/" }] },
]

const hrefOf = (name: string, role = "link") => screen.getByRole(role, { name }).getAttribute("href")

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe("header links", () => {
  it("opens a group as a menu", () => {
    render(createElement(HeaderLinks, { links }))
    expect(hrefOf("Plain")).toBe("/plain/")
    expect(screen.queryByRole("menu")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "More" }))

    expect(hrefOf("One", "menuitem")).toBe("/one/")
    expect(hrefOf("Two", "menuitem")).toBe("/two/")
  })

  it("lists every link for the drawer", () => {
    render(createElement(HeaderMenu, { links }))

    expect([hrefOf("Plain"), hrefOf("One"), hrefOf("Two")]).toEqual(["/plain/", "/one/", "/two/"])
    expect(screen.getByText("More")).toBeTruthy()
  })
})

describe("banner", () => {
  const show = (id: string) => render(createElement(Banner, { base: "/", id, text: "News" }))

  it("stays dismissed for its id", () => {
    show("a")
    fireEvent.click(screen.getByRole("button", { name: "Dismiss announcement" }))
    expect(screen.queryByText("News")).toBeNull()
    cleanup()

    show("a")
    expect(screen.queryByText("News")).toBeNull()
    cleanup()

    show("b")
    expect(screen.getByText("News")).toBeTruthy()
  })

  it("cannot be closed early by its id", () => {
    expect(bannerScript("/", "</script>").match(/<\/script>/g)).toHaveLength(1)
  })
})
