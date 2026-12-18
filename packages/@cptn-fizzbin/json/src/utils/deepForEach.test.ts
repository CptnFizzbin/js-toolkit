import { describe, expect, it, vi } from "vitest"

import { deepForEach } from "./deepForEach.ts"

describe.concurrent("deepForEach", () => {
  describe("flat objects", () => {
    it("visits the root first, then each key", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach({ a: 1, b: 2, c: 3 }, (_, { fullKey }) => visited.push(fullKey))

      // Assert
      expect(visited).toEqual(["", "a", "b", "c"])
    })

    it("calls the callback with the value as the first argument", () => {
      // Arrange
      const cb = vi.fn()
      const obj = { x: 42 }

      // Act
      deepForEach(obj, cb)

      // Assert
      expect(cb).toHaveBeenCalledWith(
        42,
        expect.objectContaining({ key: "x", fullKey: "x", parent: obj }),
      )
    })

    it("calls the callback once for an empty object (the root)", () => {
      // Arrange
      const cb = vi.fn()
      const obj = {}

      // Act
      deepForEach(obj, cb)

      // Assert
      expect(cb).toHaveBeenCalledOnce()
      expect(cb).toHaveBeenCalledWith(obj, { key: "", fullKey: "", parent: undefined })
    })
  })

  describe("flat arrays", () => {
    it("visits the root first, then each element by index", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach(["a", "b", "c"], (_, { fullKey }) => visited.push(fullKey))

      // Assert
      expect(visited).toEqual(["", "0", "1", "2"])
    })

    it("calls the callback with the numeric index as key and fullKey", () => {
      // Arrange
      const cb = vi.fn()
      const arr = ["hello"]

      // Act
      deepForEach(arr, cb)

      // Assert
      expect(cb).toHaveBeenCalledWith(
        "hello",
        expect.objectContaining({ key: "0", fullKey: "0", parent: arr }),
      )
    })

    it("calls the callback once for an empty array (the root)", () => {
      // Arrange
      const cb = vi.fn()
      const arr: never[] = []

      // Act
      deepForEach(arr, cb)

      // Assert
      expect(cb).toHaveBeenCalledOnce()
      expect(cb).toHaveBeenCalledWith(arr, { key: "", fullKey: "", parent: undefined })
    })
  })

  describe("nested objects", () => {
    it("visits parent keys before child keys", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach({ a: { b: 1 } }, (_, { fullKey }) => visited.push(fullKey))

      // Assert
      expect(visited).toEqual(["", "a", "a.b"])
    })

    it("builds dot-notation fullKeys for nested properties", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach(
        { server: { tls: { certPath: "./cert.pem" } } },
        (_, { fullKey }) => visited.push(fullKey),
      )

      // Assert
      expect(visited).toEqual(["", "server", "server.tls", "server.tls.certPath"])
    })

    it("provides the immediate parent object, not the root", () => {
      // Arrange
      const cb = vi.fn()
      const inner = { certPath: "./cert.pem" }

      // Act
      deepForEach({ server: { tls: inner } }, cb)

      // Assert
      const leafCall = cb.mock.calls.find(([, { fullKey }]) => fullKey === "server.tls.certPath")
      expect(leafCall?.[1].parent).toBe(inner)
    })
  })

  describe("nested arrays", () => {
    it("visits array elements with dot-notation index paths", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach({ items: [10, 20] }, (_, { fullKey }) => visited.push(fullKey))

      // Assert
      expect(visited).toEqual(["", "items", "items.0", "items.1"])
    })

    it("recurses into objects inside arrays", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach({ list: [{ name: "alice" }] }, (_, { fullKey }) => visited.push(fullKey))

      // Assert
      expect(visited).toEqual(["", "list", "list.0", "list.0.name"])
    })
  })

  describe("scalar root values", () => {
    it("calls the callback once for a string root with empty key and no parent", () => {
      // Arrange
      const cb = vi.fn()

      // Act
      deepForEach("hello", cb)

      // Assert
      expect(cb).toHaveBeenCalledOnce()
      expect(cb).toHaveBeenCalledWith("hello", { key: "", fullKey: "", parent: undefined })
    })

    it("calls the callback once for a number root with empty key and no parent", () => {
      // Arrange
      const cb = vi.fn()

      // Act
      deepForEach(42, cb)

      // Assert
      expect(cb).toHaveBeenCalledOnce()
      expect(cb).toHaveBeenCalledWith(42, { key: "", fullKey: "", parent: undefined })
    })

    it("calls the callback once for null with empty key and no parent", () => {
      // Arrange
      const cb = vi.fn()

      // Act
      deepForEach(null, cb)

      // Assert
      expect(cb).toHaveBeenCalledOnce()
      expect(cb).toHaveBeenCalledWith(null, { key: "", fullKey: "", parent: undefined })
    })
  })

  describe("mixed deep structures", () => {
    it("visits all nodes in a deeply mixed object/array tree", () => {
      // Arrange
      const visited: string[] = []

      // Act
      deepForEach(
        { a: { b: [{ c: 1 }, { c: 2 }] } },
        (_, { fullKey }) => visited.push(fullKey),
      )

      // Assert
      expect(visited).toEqual(["", "a", "a.b", "a.b.0", "a.b.0.c", "a.b.1", "a.b.1.c"])
    })
  })
})
