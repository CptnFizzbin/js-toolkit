import { describe, expect, it } from "vitest"

import { JsonObjectUtils } from "./jsonObjectUtils.ts"

describe("JsonObjectUtils.dotNotation", () => {
  const data = {
    top: "t",
    db: { creds: { user: "admin", port: 5432 } },
    servers: [{ host: "a", tags: ["x", "y"] }, { host: "b" }],
    matrix: [[1, 2], [3, 4]],
  }

  it("reads top-level and nested values", () => {
    expect(JsonObjectUtils.dotNotation(data, "top")).toBe("t")
    expect(JsonObjectUtils.dotNotation(data, "db.creds.user")).toBe("admin")
    expect(JsonObjectUtils.dotNotation(data, "db.creds.port")).toBe(5432)
  })

  it("returns intermediate objects and arrays", () => {
    expect(JsonObjectUtils.dotNotation(data, "db.creds")).toEqual({ user: "admin", port: 5432 })
    expect(JsonObjectUtils.dotNotation(data, "servers.0.tags")).toEqual(["x", "y"])
  })

  it("traverses arrays by index", () => {
    expect(JsonObjectUtils.dotNotation(data, "servers.0.host")).toBe("a")
    expect(JsonObjectUtils.dotNotation(data, "servers.1.host")).toBe("b")
    expect(JsonObjectUtils.dotNotation(data, "servers.0.tags.1")).toBe("y")
    expect(JsonObjectUtils.dotNotation(data, "matrix.1.0")).toBe(3)
  })

  it("returns undefined for missing keys or out-of-range indexes", () => {
    expect(JsonObjectUtils.dotNotation(data, "nope")).toBeUndefined()
    expect(JsonObjectUtils.dotNotation(data, "db.nope.user")).toBeUndefined()
    expect(JsonObjectUtils.dotNotation(data, "servers.5.host")).toBeUndefined()
  })

  it("returns undefined when traversing through a scalar or null", () => {
    expect(JsonObjectUtils.dotNotation(data, "top.length")).toBeUndefined()
    expect(JsonObjectUtils.dotNotation({ a: null }, "a.b")).toBeUndefined()
  })
})
