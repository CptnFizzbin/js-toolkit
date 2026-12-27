import { describe, expect, it } from "vitest"

import { findAnchorLinks, findAnchorTargets } from "./links.ts"

describe("anchors in HTML", () => {
  it("ignores comments, closed or not", () => {
    const html = "<a href=\"#a\"></a><!-- <a href=\"#b\"> --><p id=\"c\"></p><!-- <!-- <p id=\"d\">"

    expect(findAnchorLinks(html)).toEqual(["a"])
    expect([...findAnchorTargets(html)]).toEqual(["c"])
  })
})
