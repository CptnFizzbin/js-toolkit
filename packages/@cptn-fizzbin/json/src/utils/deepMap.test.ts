import { describe, expect, it, vi } from "vitest"

import type { JsonValue } from "../types.ts"
import { deepMap } from "./deepMap.ts"

describe.concurrent("deepMap", () => {
  describe("identity mapper", () => {
    it("returns a structurally equal value for a flat object", () => {
      const result = deepMap({ a: 1, b: 2 }, (v) => v)
      expect(result).toEqual({ a: 1, b: 2 })
    })

    it("returns a new object reference for a flat object", () => {
      const obj = { a: 1 }
      const result = deepMap(obj, (v) => v)
      expect(result).not.toBe(obj)
    })

    it("returns a structurally equal value for a nested object", () => {
      const result = deepMap({ a: { b: 1 } }, (v) => v)
      expect(result).toEqual({ a: { b: 1 } })
    })

    it("returns a structurally equal value for an array", () => {
      const result = deepMap([1, 2, 3], (v) => v)
      expect(result).toEqual([1, 2, 3])
    })

    it("calls the mapper once for an empty object root", () => {
      const cb = vi.fn((v: JsonValue) => v)
      deepMap({}, cb)
      expect(cb).toHaveBeenCalledOnce()
    })

    it("calls the mapper once for an empty array root", () => {
      const cb = vi.fn((v: JsonValue) => v)
      deepMap([], cb)
      expect(cb).toHaveBeenCalledOnce()
    })
  })

  describe("value transformation", () => {
    it("transforms leaf values in a flat object", () => {
      const result = deepMap({ a: 1, b: 2 }, (v) => typeof v === "number" ? v * 2 : v)
      expect(result).toEqual({ a: 2, b: 4 })
    })

    it("transforms nested leaf values", () => {
      const result = deepMap({ x: { y: "hello" } }, (v) => typeof v === "string" ? v.toUpperCase() : v)
      expect(result).toEqual({ x: { y: "HELLO" } })
    })

    it("can replace a value at a specific key using fullKey", () => {
      const result = deepMap(
        { a: "foo", b: "bar" },
        (v, { fullKey }) => fullKey === "a" ? "replaced" : v,
      )
      expect(result).toEqual({ a: "replaced", b: "bar" })
    })

    it("transforms array element values", () => {
      const result = deepMap([1, 2, 3], (v) => typeof v === "number" ? v * 10 : v)
      expect(result).toEqual([10, 20, 30])
    })
  })

  describe("container replacement", () => {
    it("uses the returned value when the mapper replaces a container node", () => {
      const sentinel = { $file: "./path" }
      const fileRef = { __file__: { path: "./path" } }
      const result = deepMap(
        { config: sentinel },
        (v) => v === sentinel ? fileRef : v,
      )
      expect(result).toEqual({ config: fileRef })
    })

    it("does not recurse into a replaced container node", () => {
      const visited: unknown[] = []
      const sentinel = { child: "value" }
      const replacement = { replaced: true }
      deepMap({ node: sentinel }, (v) => {
        visited.push(v)
        return v === sentinel ? replacement : v
      })
      expect(visited).not.toContain(true)
    })
  })

  describe("traversal", () => {
    it("visits the root first, then children (pre-order)", () => {
      const visited: string[] = []
      deepMap({ a: { b: 1 } }, (v, { fullKey }) => {
        visited.push(fullKey)
        return v
      })
      expect(visited).toEqual(["", "a", "a.b"])
    })

    it("builds dot-notation fullKeys for nested properties", () => {
      const keys: string[] = []
      deepMap(
        { server: { tls: { certPath: "./cert.pem" } } },
        (v, { fullKey }) => {
          keys.push(fullKey)
          return v
        },
      )
      expect(keys).toEqual(["", "server", "server.tls", "server.tls.certPath"])
    })

    it("provides the immediate parent object, not the root", () => {
      const cb = vi.fn((v: JsonValue) => v)
      const inner = { certPath: "./cert.pem" }
      deepMap({ server: { tls: inner } }, cb)
      // eslint-disable-next-line @cptn-fizzbin/no-as-unknown-as
      const leafCall = (cb.mock.calls as unknown as [unknown, { fullKey: string; parent: unknown }][])
        .find(([, { fullKey }]) => fullKey === "server.tls.certPath")
      expect(leafCall?.[1].parent).toBe(inner)
    })

    it("calls the callback with the numeric index as key for array elements", () => {
      const cb = vi.fn((v: JsonValue) => v)
      const arr = ["hello"]
      deepMap(arr, cb)
      expect(cb).toHaveBeenCalledWith(
        "hello",
        expect.objectContaining({ key: "0", fullKey: "0", parent: arr }),
      )
    })

    it("visits array elements with dot-notation index paths", () => {
      const keys: string[] = []
      deepMap({ items: [10, 20] }, (v, { fullKey }) => {
        keys.push(fullKey)
        return v
      })
      expect(keys).toEqual(["", "items", "items.0", "items.1"])
    })

    it("recurses into objects inside arrays", () => {
      const keys: string[] = []
      deepMap({ list: [{ name: "alice" }] }, (v, { fullKey }) => {
        keys.push(fullKey)
        return v
      })
      expect(keys).toEqual(["", "list", "list.0", "list.0.name"])
    })
  })

  describe("scalar roots", () => {
    it("applies the mapper to a string root", () => {
      const result = deepMap("hello", (v) => typeof v === "string" ? v.toUpperCase() : v)
      expect(result).toBe("HELLO")
    })

    it("applies the mapper to a number root", () => {
      const result = deepMap(42, (v) => typeof v === "number" ? v + 1 : v)
      expect(result).toBe(43)
    })

    it("applies the mapper to null", () => {
      const result = deepMap(null, () => "replaced")
      expect(result).toBe("replaced")
    })
  })

  describe("mixed deep structures", () => {
    it("visits all nodes in a deeply mixed object/array tree", () => {
      const visited: string[] = []
      deepMap(
        { a: { b: [{ c: 1 }, { c: 2 }] } },
        (v, { fullKey }) => {
          visited.push(fullKey)
          return v
        },
      )
      expect(visited).toEqual(["", "a", "a.b", "a.b.0", "a.b.0.c", "a.b.1", "a.b.1.c"])
    })

    it("transforms values throughout a deeply mixed tree", () => {
      const result = deepMap(
        { a: { b: [{ c: 1 }, { c: 2 }] } },
        (v) => typeof v === "number" ? v * 10 : v,
      )
      expect(result).toEqual({ a: { b: [{ c: 10 }, { c: 20 }] } })
    })
  })
})
