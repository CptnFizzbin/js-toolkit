/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it, vi } from "vitest"

import { MissingDependenciesError } from "#/errors/missingDependenciesError.ts"
import type { UnwrapServiceRef } from "#/services/serviceRef.ts"
import { createServiceRef } from "#/services/serviceRef.ts"

import { ContextBuilder } from "./contextBuilder.ts"

const dbRef = createServiceRef<{ query: () => string }>({
  id: "db",
  factory: () => ({ query: () => "result" }),
})

class UserService {
  public static readonly ref = createServiceRef({
    id: UserService.name,
    factory: (ctx) => new UserService({
      db: ctx.resolve(dbRef),
    }),
  })

  readonly db: UnwrapServiceRef<typeof dbRef>

  constructor(deps: { db: UnwrapServiceRef<typeof dbRef> }) {
    this.db = deps.db
  }
}

class OrderService {
  public static readonly ref = createServiceRef({
    id: OrderService.name,
    factory: (ctx) => new OrderService({
      userService: ctx.resolve(UserService.ref),
    }),
  })

  readonly userService: UserService

  constructor(deps: { userService: UserService }) {
    this.userService = deps.userService
  }
}

describe("ContextBuilder", () => {
  describe("build", () => {
    it("gives the context a snapshot of the registrations made so far", () => {
      const builder = new ContextBuilder().add(dbRef)
      const ctx = builder.build()

      builder.add(UserService.ref)

      expect(ctx.serviceIds).toEqual(["db"])
      expect(builder.build().serviceIds).toEqual(["db", UserService.name])
    })
  })

  describe("build - declared deps", () => {
    const cacheRef = createServiceRef<object>("cache")

    const reportRef = createServiceRef({
      id: "report",
      deps: { db: dbRef, cache: cacheRef },
      factory: ({ db, cache }) => ({ db, cache }),
    })

    it("builds when every declared dependency is registered", () => {
      const ctx = new ContextBuilder()
        .add(dbRef)
        .add(cacheRef, {})
        .add(reportRef)
        .build()

      expect(ctx.resolve(reportRef).db).toBe(ctx.resolve(dbRef))
    })

    it("throws listing every missing dependency that has no factory", () => {
      const otherRef = createServiceRef<object>("other")
      const brokenRef = createServiceRef({
        id: "broken",
        deps: { cache: cacheRef, other: otherRef },
        factory: () => ({}),
      })
      const builder = new ContextBuilder().add(brokenRef)

      expect(() => builder.build()).toThrow(MissingDependenciesError)
      expect(() => builder.build()).toThrow(
        expect.objectContaining({
          missing: [
            { serviceId: "broken", dependencyId: "cache" },
            { serviceId: "broken", dependencyId: "other" },
          ],
        }),
      )
    })

    it("auto-registers unregistered dependencies that have a factory", () => {
      const builder = new ContextBuilder().add(cacheRef, {}).add(reportRef)
      const ctx = builder.build()

      expect(ctx.serviceIds).toContain("db")
      expect(ctx.resolve(reportRef).db).toBe(ctx.resolve(dbRef))
    })

    it("auto-registers transitive dependencies", () => {
      const summaryRef = createServiceRef({
        id: "summary",
        deps: { report: reportRef },
        factory: ({ report }) => ({ report }),
      })
      const ctx = new ContextBuilder().add(cacheRef, {}).add(summaryRef).build()

      expect(ctx.resolve(summaryRef).report.db).toBe(ctx.resolve(dbRef))
    })

    it("does not auto-register on the builder, so explicit adds still work", () => {
      const builder = new ContextBuilder().add(cacheRef, {}).add(reportRef)
      builder.build()

      expect(() => builder.add(dbRef)).not.toThrow()
    })

    it("prefers an explicitly registered dependency", () => {
      const stub = { query: () => "stub" }
      const ctx = new ContextBuilder().add(cacheRef, {}).add(dbRef, stub).add(reportRef).build()

      expect(ctx.resolve(reportRef).db).toBe(stub)
    })

    it("does not construct any services while checking", () => {
      const factory = vi.fn(() => ({ query: () => "result" }))
      const spiedDbRef = createServiceRef({ id: "db", factory })

      new ContextBuilder()
        .add(spiedDbRef)
        .add(cacheRef, {})
        .add(reportRef)
        .build()

      expect(factory).not.toHaveBeenCalled()
    })

    it("ignores declared deps when the ref is registered with an instance", () => {
      const stub = { db: { query: () => "stub" }, cache: {} }
      expect(() => new ContextBuilder().add(reportRef, stub).build()).not.toThrow()
    })

    it("ignores declared deps when the ref is registered with a provider", () => {
      const stub = { db: { query: () => "stub" }, cache: {} }
      expect(() => new ContextBuilder().add(reportRef, () => stub).build()).not.toThrow()
    })

    it("keeps declared deps on cloned builders", () => {
      const builder = new ContextBuilder().add(reportRef).clone()
      expect(() => builder.build()).toThrow(MissingDependenciesError)
    })
  })

  describe("add - self-describing ServiceRefWithFactory", () => {
    it("resolves via the bundled factory", () => {
      const ctx = new ContextBuilder().add(dbRef).build()
      expect(ctx.resolve(dbRef)).toEqual({ query: expect.any(Function) })
    })
  })

  describe("add - class with a static ref", () => {
    it("resolves by constructing the class with the context", () => {
      const ctx = new ContextBuilder()
        .add(dbRef)
        .add(UserService.ref)
        .build()

      expect(ctx.resolve(UserService.ref)).toBeInstanceOf(UserService)
    })

    it("injects transitive dependencies", () => {
      const ctx = new ContextBuilder()
        .add(dbRef)
        .add(UserService.ref)
        .add(OrderService.ref)
        .build()

      expect(ctx.resolve(OrderService.ref).userService).toBeInstanceOf(UserService)
    })
  })

  describe("add - explicit provider function", () => {
    it("resolves via the provider", () => {
      const repoRef = createServiceRef<{ name: string }>("repo")

      const ctx = new ContextBuilder()
        .add(repoRef, () => ({ name: "custom" }))
        .build()

      expect(ctx.resolve(repoRef).name).toBe("custom")
    })

    it("passes the built context to the provider", () => {
      const repoRef = createServiceRef<{ db: object }>("repo")

      const ctx = new ContextBuilder()
        .add(dbRef)
        .add(repoRef, (c) => ({ db: c.resolve(dbRef) }))
        .build()

      expect(ctx.resolve(repoRef).db).toBe(ctx.resolve(dbRef))
    })
  })

  describe("add - pre-built instance", () => {
    it("resolves to the exact instance supplied", () => {
      const instance = { query: () => "preset" }

      const ctx = new ContextBuilder()
        .add(dbRef, instance)
        .build()

      expect(ctx.resolve(dbRef)).toBe(instance)
    })
  })

  describe("addOrReplace", () => {
    it("replaces an existing registration without touching its dependencies", () => {
      const other = { query: () => "other" }
      const ctx = new ContextBuilder()
        .add(dbRef)
        .add(UserService.ref)
        .addOrReplace(dbRef, other)
        .build()

      expect(ctx.resolve(dbRef)).toBe(other)
      expect(ctx.resolve(UserService.ref)).toBeInstanceOf(UserService)
    })

    it("does not override deps already registered when replacing a factory ref", () => {
      const other = { query: () => "other" }
      const ctx = new ContextBuilder()
        .add(dbRef, other)
        .addOrReplace(UserService.ref)
        .build()

      expect(ctx.resolve(dbRef)).toBe(other)
    })

    it("registers when not yet present", () => {
      const ctx = new ContextBuilder().addOrReplace(dbRef).build()
      expect(ctx.resolve(dbRef).query()).toBe("result")
    })
  })

  describe("addScope", () => {
    it("behaves like scope", () => {
      const ref = createServiceRef({ id: "r", scope: "request", factory: () => ({}) })
      expect(() => new ContextBuilder().addScope("request").add(ref)).not.toThrow()
    })
  })

  describe("ContextBuilder.from()", () => {
    it("returns a builder seeded from the context without affecting it", () => {
      const ctx = new ContextBuilder().add(dbRef).build()
      const other = { query: () => "edited" }
      const edited = ContextBuilder.from(ctx).addOrReplace(dbRef, other).build()

      expect(edited.resolve(dbRef)).toBe(other)
      expect(ctx.resolve(dbRef).query()).toBe("result")
    })
  })

  describe("resolve", () => {
    it("returns the same singleton instance on repeated calls", () => {
      const ctx = new ContextBuilder().add(dbRef).build()
      expect(ctx.resolve(dbRef)).toBe(ctx.resolve(dbRef))
    })

    it("auto-registers a factory ref that was not added", () => {
      const ctx = new ContextBuilder().build()
      expect(ctx.resolve(dbRef)).toBeDefined()
    })

    it("resolves by class reference", () => {
      const ctx = new ContextBuilder().add(dbRef).add(UserService.ref).build()
      expect(ctx.resolve(UserService.ref)).toBeInstanceOf(UserService)
    })
  })

  describe("exit cleanup", () => {
    it("cleans up built contexts on beforeExit, but not ones already cleaned up", async () => {
      const cleanup = vi.fn(() => Promise.resolve())
      const ref = createServiceRef({ id: "exit-svc", factory: () => ({}), cleanup })
      const live = new ContextBuilder().add(ref).build()
      const done = new ContextBuilder().add(ref).build()
      live.resolve(ref)
      done.resolve(ref)
      await done.cleanup()
      cleanup.mockClear()

      const proc = (globalThis as { process?: { emit: (event: string, code: number) => void } }).process
      proc?.emit("beforeExit", 0)
      await vi.waitFor(() => expect(cleanup).toHaveBeenCalledTimes(1))
    })
  })
})
