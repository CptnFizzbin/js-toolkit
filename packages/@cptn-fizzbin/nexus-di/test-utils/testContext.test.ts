/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { Context } from "#/context/context.ts"
import { createServiceRef } from "#/index.ts"

import { TestContext } from "./testContext.ts"

const dbRef = createServiceRef<{ query: () => string }>("test-utils.db")

class UserService {
  public static ref = createServiceRef<UserService>(UserService.name)

  readonly db: { query: () => string }

  constructor(ctx: Context) {
    this.db = ctx.resolve(dbRef)
  }
}

describe("TestContext", () => {
  it("resolves a provider registered via add()", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, () => ({ query: () => "stubbed" }))

    expect(ctx.resolve(dbRef).query()).toBe("stubbed")
  })

  it("caches the resolved instance as a singleton", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, () => ({ query: () => "stubbed" }))

    expect(ctx.resolve(dbRef)).toBe(ctx.resolve(dbRef))
  })

  it("allows a class-under-test to resolve its own dependencies from the stub", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, () => ({ query: () => "stubbed" }))

    const userService = new UserService(ctx)
    expect(userService.db.query()).toBe("stubbed")
  })

  it("accepts a class reference in place of a ServiceRef", () => {
    const ctx = new TestContext()
    ctx.add(UserService.ref, () => new UserService(ctx))
    ctx.add(dbRef, () => ({ query: () => "stubbed" }))

    expect(ctx.resolve(UserService.ref)).toBeInstanceOf(UserService)
  })

  it("allows re-registering a provider for the same service without throwing", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, () => ({ query: () => "first" }))
    ctx.add(dbRef, () => ({ query: () => "second" }))

    expect(ctx.resolve(dbRef).query()).toBe("second")
  })

  it("throws when resolving a service that was never registered", () => {
    const ctx = new TestContext()
    expect(() => ctx.resolve(dbRef)).toThrow(
      `Service not found in context: ${dbRef.serviceId}`,
    )
  })

  it("throws when re-registering a service that has already been instantiated", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, () => ({ query: () => "first" }))
    ctx.resolve(dbRef)

    expect(() => ctx.add(dbRef, () => ({ query: () => "second" }))).toThrow(
      "Cannot change the provider for service that has already been instantiated.",
    )
  })

  it("accepts a plain value in place of a provider function", () => {
    const ctx = new TestContext()
    ctx.add(dbRef, { query: () => "stubbed" })

    expect(ctx.resolve(dbRef).query()).toBe("stubbed")
  })

  it("returns itself from add() so calls can be chained", () => {
    const ctx = new TestContext()
      .add(dbRef, { query: () => "stubbed" })
      .add(UserService.ref, (c: Context) => new UserService(c))

    expect(ctx.resolve(UserService.ref)).toBeInstanceOf(UserService)
  })

  describe("wrap()", () => {
    it("opens up an existing Context for modification, preserving its providers", () => {
      const services = new Map<string, (ctx: Context) => unknown>([
        [dbRef.serviceId, () => ({ query: () => "original" })],
      ])
      const baseCtx = new Context({ services, scopes: new Set(["global"]) })

      const testCtx = TestContext.wrap(baseCtx)

      expect(testCtx.resolve(dbRef).query()).toBe("original")
    })

    it("allows overriding a provider inherited from the wrapped Context", () => {
      const services = new Map<string, (ctx: Context) => unknown>([
        [dbRef.serviceId, () => ({ query: () => "original" })],
      ])
      const baseCtx = new Context({ services, scopes: new Set(["global"]) })

      const testCtx = TestContext.wrap(baseCtx)
      testCtx.add(dbRef, { query: () => "overridden" })

      expect(testCtx.resolve(dbRef).query()).toBe("overridden")
    })

    it("does not mutate the wrapped Context's own providers", () => {
      const services = new Map<string, (ctx: Context) => unknown>()
      services.set(dbRef.serviceId, () => ({ query: () => "original" }))

      const baseCtx = new Context({ services, scopes: new Set(["global"]) })

      TestContext.wrap(baseCtx).add(dbRef, { query: () => "overridden" })

      expect(baseCtx.resolve(dbRef).query()).toBe("original")
    })
  })

  describe("partial providers", () => {
    it("allows a provider to return only a subset of an object service's properties", () => {
      const repoRef = createServiceRef<{ find: () => string; save: () => void }>("test-utils.repo")
      const ctx = new TestContext()

      ctx.add(repoRef, () => ({ find: () => "stubbed-find" }))

      const repo = ctx.resolve(repoRef)
      expect(repo.find()).toBe("stubbed-find")
      expect(repo.save).toBeUndefined()
    })

    it("allows a class-under-test to run against a partially stubbed dependency", () => {
      const ctx = new TestContext()
      ctx.add(dbRef, () => ({}))

      const userService = new UserService(ctx)
      expect(userService.db.query).toBeUndefined()
    })

    it("still allows a fully-shaped object to be provided", () => {
      const repoRef = createServiceRef<{ find: () => string; save: () => void }>("test-utils.repo.full")
      const ctx = new TestContext()

      ctx.add(repoRef, () => ({ find: () => "full-find", save: () => {} }))

      const repo = ctx.resolve(repoRef)
      expect(repo.find()).toBe("full-find")
      expect(typeof repo.save).toBe("function")
    })

    it("allows a partial stub when the service is a class reference", () => {
      const ctx = new TestContext()
      ctx.add(UserService.ref, () => ({ db: { query: () => "stubbed" } }))

      const userService = ctx.resolve(UserService.ref)
      expect(userService.db.query()).toBe("stubbed")
    })
  })
})
