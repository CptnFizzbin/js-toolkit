import { describe, expect, it } from "vitest"

import { stringifyUnknown } from "./stringifyUnknown.ts"

describe.concurrent("stringifyUnknown", () => {
  it("returns a string as-is", () => {
    expect(stringifyUnknown("boom")).toBe("boom")
  })

  it("replaces a nested reference to a containing object", () => {
    const parent: Record<string, unknown> = { id: 1 }
    parent.children = [{ id: 2, parent }]
    expect(stringifyUnknown(parent)).toBe("{\"id\":1,\"children\":[{\"id\":2,\"parent\":\"[cyclical reference]\"}]}")
  })

  it("replaces a self-reference inside an array", () => {
    const list: unknown[] = [1]
    list.push(list)
    expect(stringifyUnknown(list)).toBe("[1,\"[cyclical reference]\"]")
  })

  it("keeps an object that is repeated without being cyclical", () => {
    const shared = { id: 1 }
    expect(stringifyUnknown({ a: shared, b: { shared }, c: shared }))
      .toBe("{\"a\":{\"id\":1},\"b\":{\"shared\":{\"id\":1}},\"c\":{\"id\":1}}")
  })

  it.each([
    [undefined, "undefined"],
    [null, "null"],
    [10n, "10"],
    [Symbol("boom"), "Symbol(boom)"],
  ])("renders %s without throwing", (value, expected) => {
    expect(stringifyUnknown(value)).toBe(expected)
  })
})
