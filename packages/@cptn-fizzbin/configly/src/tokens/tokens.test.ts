/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it, vi } from "vitest"

import { parseData } from "#/loader.ts"
import type { ConfiglyPluginObject } from "#/plugins/index.ts"
import type { ConfiglyProvider } from "#/providers/configlyProvider.ts"
import { mocks } from "#test-utils/index.ts"

type Store = Record<string, string | null | undefined>

const provider = (store: Store, extra: Partial<ConfiglyProvider> = {}): ConfiglyProvider => ({
  name: "fake",
  resolve: (ref) => store[ref],
  ...extra,
})

const load = async (data: unknown, store: Store = {}, plugins: ConfiglyPluginObject[] = []) =>
  parseData({
    data: [data as never],
    logger: mocks.logger(),
    plugins: [{ providers: [provider(store)] }, ...plugins],
  })

const one = async (value: string, store: Store = {}) => (await load({ v: value }, store) as { v: unknown }).v

const rejection = (promise: Promise<unknown>): Promise<Error> =>
  promise.then(
    () => {
      throw new Error("expected the promise to reject")
    },
    (error: unknown) => error as Error,
  )

describe("provider tokens", () => {
  describe("semantics table", () => {
    it("resolves a plain token to its value", async () => {
      // Arrange
      const store: Store = { a: "x" }

      // Act
      const result = await one("$!fake{a}", store)

      // Assert
      expect(result).toBe("x")
    })

    it("throws on a plain token whose value is missing, null or empty", async () => {
      // Arrange
      const token = "$!fake{a}"

      // Act
      const missing = await rejection(one(token, {}))
      const nullish = await rejection(one(token, { a: null }))
      const empty = await rejection(one(token, { a: "" }))

      // Assert
      expect(missing.message).toMatch(/no value found/)
      expect(nullish.message).toMatch(/no value found/)
      expect(empty.message).toMatch(/empty value/)
    })

    it("resolves an optional token to undefined when nullish and keeps ''", async () => {
      // Arrange
      const token = "$!?fake{a}"

      // Act
      const missing = await one(token, {})
      const empty = await one(token, { a: "" })
      const present = await one(token, { a: "x" })

      // Assert
      expect(missing).toBeUndefined()
      expect(empty).toBe("")
      expect(present).toBe("x")
    })

    it("resolves an optional embedded token to ''", async () => {
      // Arrange
      const value = "a-$!?fake{x}-b"

      // Act
      const result = await one(value, {})

      // Assert
      expect(result).toBe("a--b")
    })

    it("applies :- to nullish and empty values and :! only to nullish", async () => {
      // Arrange
      const empty: Store = { a: "" }

      // Act
      const dashMissing = await one("$!fake{a:-d}", {})
      const dashEmpty = await one("$!fake{a:-d}", empty)
      const dashPresent = await one("$!fake{a:-d}", { a: "v" })
      const bangMissing = await one("$!fake{a:!d}", {})
      const bangEmpty = await one("$!fake{a:!d}", empty)

      // Assert
      expect(dashMissing).toBe("d")
      expect(dashEmpty).toBe("d")
      expect(dashPresent).toBe("v")
      expect(bangMissing).toBe("d")
      expect(bangEmpty).toBe("")
    })

    it("keeps the key as undefined when an optional token resolves undefined", async () => {
      // Arrange
      const data = { a: "$!?fake{x}", b: "ok" }

      // Act
      const result = await load(data)

      // Assert
      expect(result).toEqual({ a: undefined, b: "ok" })
    })
  })

  describe("casts", () => {
    it("casts values and defaults", async () => {
      // Arrange
      const store: Store = { a: "42", b: "TRUE", c: "7" }

      // Act
      const int = await one("$!fake{a|int}", store)
      const defaultInt = await one("$!fake{x:-1994|int}", store)
      const bool = await one("$!fake{b|bool}", store)
      const string = await one("$!fake{c|string}", store)
      const optional = await one("$!?fake{x|int}", store)

      // Assert
      expect(int).toBe(42)
      expect(defaultInt).toBe(1994)
      expect(bool).toBe(true)
      expect(string).toBe("7")
      expect(optional).toBeUndefined()
    })

    it("rejects a bad cast without leaking the value", async () => {
      // Arrange
      const store: Store = { a: "s3cret" }

      // Act
      const error = await rejection(one("$!fake{a|int}", store))

      // Assert
      expect(error.message).toMatch(/cast to int/)
      expect(error.message).not.toContain("s3cret")
    })

    it("rejects an unknown cast", async () => {
      // Arrange
      const store: Store = { a: "1" }

      // Act
      const error = await rejection(one("$!fake{a|float}", store))

      // Assert
      expect(error.message).toMatch(/unknown cast/)
    })

    it("rejects a cast on an embedded token", async () => {
      // Arrange
      const store: Store = { a: "1" }

      // Act
      const error = await rejection(one("x-$!fake{a|int}", store))

      // Assert
      expect(error.message).toMatch(/whole value/)
    })
  })

  describe("embedding and aliases", () => {
    it("resolves embedded tokens", async () => {
      // Arrange
      const store: Store = { p: "pw", d: "db" }

      // Act
      const result = await one("pg://u:$!fake{p}@h/$!fake{d}", store)

      // Assert
      expect(result).toBe("pg://u:pw@h/db")
    })

    it("does not re-scan resolved values", async () => {
      // Arrange
      const store: Store = { a: "$!fake{b}" }

      // Act
      const result = await one("$!fake{a}", store)

      // Assert
      expect(result).toBe("$!fake{b}")
    })

    it("scans string values in arrays and nested objects, not keys", async () => {
      // Arrange
      const data = { "$!fake{a}": { list: ["$!fake{a}"] } }

      // Act
      const result = await load(data, { a: "x" })

      // Assert
      expect(result).toEqual({ "$!fake{a}": { list: ["x"] } })
    })
  })

  describe("escapes", () => {
    it("escapes a provider token and an alias", async () => {
      // Arrange
      const tokenValue = "\\$!fake{a}"
      const aliasValue = "\\${VAR}"

      // Act
      const token = await one(tokenValue)
      const alias = await one(aliasValue)

      // Assert
      expect(token).toBe("$!fake{a}")
      expect(alias).toBe("${VAR}")
    })

    it("treats a double backslash as a literal backslash and resolves the token", async () => {
      // Arrange
      const store: Store = { a: "x" }

      // Act
      const result = await one("\\\\$!fake{a}", store)

      // Assert
      expect(result).toBe("\\x")
    })

    it("leaves other backslashes literal", async () => {
      // Arrange
      const value = "C:\\dir\\file"

      // Act
      const result = await one(value)

      // Assert
      expect(result).toBe("C:\\dir\\file")
    })

    it("supports escapes inside a token body", async () => {
      // Arrange
      const store: Store = { "a}b": "x", "a:-b": "y" }

      // Act
      const braces = await one("$!fake{a\\}b}", store)
      const defaultBrace = await one("$!fake{a:-x\\}y}", {})
      const operator = await one("$!fake{a\\:-b}", store)

      // Assert
      expect(braces).toBe("x")
      expect(defaultBrace).toBe("x}y")
      expect(operator).toBe("y")
    })

    it("errors on a trailing lone backslash", async () => {
      // Arrange
      const value = "$!fake{a\\"

      // Act
      const error = await rejection(one(value))

      // Assert
      expect(error.message).toMatch(/trailing backslash/)
    })
  })

  describe("errors", () => {
    it("names the config key path", async () => {
      // Arrange
      const data = { a: { b: ["$!fake{x}"] } }

      // Act
      const error = await rejection(load(data))

      // Assert
      expect(error.message).toMatch(/"a\.b\[0\]"/)
    })

    it("throws for unknown providers and malformed tokens", async () => {
      // Arrange
      const unknown = "$!nope{a}"
      const noRef = "$!fake{}"
      const unterminated = "$!fake{abc"

      // Act
      const unknownError = await rejection(one(unknown))
      const noRefError = await rejection(one(noRef))
      const unterminatedError = await rejection(one(unterminated))

      // Assert
      expect(unknownError.message).toMatch(/unknown provider "nope"/)
      expect(noRefError.message).toMatch(/missing reference/)
      expect(unterminatedError.message).toMatch(/unterminated/)
    })

    it("leaves a bare $! literal", async () => {
      // Arrange
      const bare = "cost $!"
      const spaced = "$! {x}"

      // Act
      const bareResult = await one(bare)
      const spacedResult = await one(spaced)

      // Assert
      expect(bareResult).toBe("cost $!")
      expect(spacedResult).toBe("$! {x}")
    })

    it("propagates provider failures even with a default", async () => {
      // Arrange
      const boom: ConfiglyProvider = {
        name: "boom",
        resolve: () => {
          throw new Error("denied")
        },
      }

      // Act
      const error = await rejection(parseData({ data: [{ v: "$!boom{a:-d}" }], middleware: [{ providers: [boom] }] }))

      // Assert
      expect(error.message).toMatch(/denied/)
    })

    it("throws on duplicate provider names", async () => {
      // Arrange
      const duplicate: ConfiglyPluginObject = { providers: [provider({})] }

      // Act
      const error = await rejection(load({}, {}, [duplicate]))

      // Assert
      expect(error.message).toMatch(/Duplicate/)
    })
  })

  describe("ordering and lifecycle", () => {
    it("resolves tokens produced by other parseValue middleware", async () => {
      // Arrange
      const swap: ConfiglyPluginObject = { parseValue: (v) => (v === "swap" ? "$!fake{a}" : v) }

      // Act
      const result = await load({ v: "swap" }, { a: "x" }, [swap])

      // Assert
      expect(result).toEqual({ v: "x" })
    })

    it("passes the key path to the provider", async () => {
      // Arrange
      const resolve = vi.fn(() => "x")

      // Act
      await parseData({ data: [{ a: { b: "$!p{r}" } }], middleware: [{ providers: [{ name: "p", resolve }] }] })

      // Assert
      expect(resolve).toHaveBeenCalledWith("r", expect.objectContaining({ path: "a.b" }))
    })

    it("calls before/afterResolve once per load, even on failure", async () => {
      // Arrange
      const before = vi.fn()
      const after = vi.fn()
      const p = provider({}, { beforeResolve: before, afterResolve: after })

      // Act
      await rejection(parseData({ data: [{ a: "$!fake{x}", b: "$!fake{y}" }], middleware: [{ providers: [p] }] }))

      // Assert
      expect(before).toHaveBeenCalledTimes(1)
      expect(after).toHaveBeenCalledTimes(1)
    })

    it("applies emptyStringAsUndefined to resolved values", async () => {
      // Arrange
      const data = { v: "$!?fake{a}", w: "$!?fake{b}" }

      // Act
      const result = await parseData({
        data: [data],
        emptyStringAsUndefined: true,
        middleware: [{ providers: [provider({ b: "" })] }],
      })

      // Assert
      expect(result).toEqual({ v: undefined, w: undefined })
    })
  })
})
