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

  it("uses a custom toString()", () => {
    const value = { code: 1, toString: () => "custom text" }
    expect(stringifyUnknown(value)).toBe("custom text")
  })

  it("uses an inherited toString()", () => {
    class Failure {
      public toString() {
        return "Failure(1)"
      }
    }
    expect(stringifyUnknown(new Failure())).toBe("Failure(1)")
    expect(stringifyUnknown(new URL("https://example.com/a"))).toBe("https://example.com/a")
  })

  it("falls back to JSON when toString() returns [object Object]", () => {
    const value = { code: 1, toString: () => "[object Object]" }
    expect(stringifyUnknown(value)).toBe("{\"code\":1}")
  })

  it("falls back to JSON when toString() throws", () => {
    const value = {
      code: 1,
      toString: () => {
        throw new Error("broken")
      },
    }
    expect(stringifyUnknown(value)).toBe("{\"code\":1}")
  })

  it("falls back to JSON when there is no toString()", () => {
    const value = Object.assign(Object.create(null) as object, { code: 1 })
    expect(stringifyUnknown(value)).toBe("{\"code\":1}")
  })

  it("renders an array of objects as JSON", () => {
    expect(stringifyUnknown([{ code: 1 }, { code: 2 }])).toBe("[{\"code\":1},{\"code\":2}]")
  })

  it("returns [object Object] when JSON cannot represent the object either", () => {
    expect(stringifyUnknown({ size: 10n })).toBe("[object Object]")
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
