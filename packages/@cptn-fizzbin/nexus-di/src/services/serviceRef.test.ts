/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, expectTypeOf, it, vi } from "vitest"

import type { Context } from "#/context/context.ts"
import { ContextBuilder } from "#/context/contextBuilder.ts"

import type { IdentifiedServiceRef, ValidatedServiceDeps } from "./serviceRef.ts"
import { createServiceRef } from "./serviceRef.ts"

describe("createServiceRef", () => {
  it("creates a token-only ref with the correct shape", () => {
    const ref = createServiceRef<object>("my-service")
    expect(ref.serviceId).toBe("my-service")
    expect(ref.name).toBe("my-service")
    expect("factory" in ref).toBe(false)
  })

  it("creates a self-describing ref when a factory is provided", () => {
    const factory = () => ({ value: 42 })
    const ref = createServiceRef({ id: "my-service", factory })
    expect(ref.factory).toBe(factory)
    expect("deps" in ref).toBe(false)
  })

  it("still accepts a bare factory function", () => {
    const factory = () => ({ value: 42 })
    const ref = createServiceRef("my-service", factory)
    expect(ref.serviceId).toBe("my-service")
    expect(ref.factory).toBe(factory)
  })

  it("carries deps and defaults to the global scope", () => {
    const depRef = createServiceRef<object>("dep")
    const ref = createServiceRef({ id: "my-service", deps: { dep: depRef }, factory: () => ({}) })
    expect(ref.serviceId).toBe("my-service")
    expect(ref.serviceScope).toBe("global")
    expect(ref.deps).toEqual({ dep: depRef })
  })

  it("carries deps alongside a scope", () => {
    const depRef = createServiceRef<object>("dep")
    const ref = createServiceRef({
      id: "my-service",
      scope: "request",
      deps: { dep: depRef },
      factory: () => ({}),
    })
    expect(ref.serviceScope).toBe("request")
    expect(ref.deps).toEqual({ dep: depRef })
  })

  it("passes resolved deps first and the context second to the factory", () => {
    const dbRef = createServiceRef<{ name: string }>({ id: "db", factory: () => ({ name: "db" }) })
    const cacheRef = createServiceRef<{ size: number }>({ id: "cache", factory: () => ({ size: 1 }) })
    const factory = vi.fn((deps: { db: { name: string }; cache: { size: number } }, _ctx: unknown) => ({ deps }))
    const ref = createServiceRef({ id: "report", deps: { db: dbRef, cache: cacheRef }, factory })

    const ctx = new ContextBuilder().add(dbRef).add(cacheRef).add(ref).build()
    ctx.resolve(ref)

    expect(factory).toHaveBeenCalledWith(
      { db: ctx.resolve(dbRef), cache: ctx.resolve(cacheRef) },
      ctx,
    )
  })

  it("types resolved deps from the declared refs", () => {
    const dbRef = createServiceRef<{ name: string }>("db")
    createServiceRef({
      id: "report",
      deps: { db: dbRef },
      factory: (deps, ctx) => {
        expectTypeOf(deps).toEqualTypeOf<{ db: { name: string } }>()
        expectTypeOf(ctx).toEqualTypeOf<Context<"global" | "singleton">>()
        return {}
      },
    })
  })

  it("does not let a global ref depend on a scoped ref", () => {
    const requestRef = createServiceRef<object, "request">({ id: "req", scope: "request" })

    createServiceRef({
      id: "my-service",
      // @ts-expect-error a global service cannot depend on a request-scoped one
      deps: { req: requestRef },
      factory: () => ({}),
    })
  })

  it("names the mis-scoped dependency in the type error", () => {
    type RequestRef = IdentifiedServiceRef<object, "request">
    type SessionRef = IdentifiedServiceRef<object, "session">
    type DbRef = IdentifiedServiceRef<object>

    type GlobalMessage =
      `Dependency "req" has scope "request", but a "global" service can only depend on "global" or "singleton" services`
    type RequestMessage =
      `Dependency "session" has scope "session", but a "request" service can only depend on "request", "global" or "singleton" services`

    expectTypeOf<ValidatedServiceDeps<{ req: RequestRef; db: DbRef }, "global">>()
      .toEqualTypeOf<{ req: GlobalMessage; db: DbRef }>()

    expectTypeOf<ValidatedServiceDeps<{ session: SessionRef }, "request">>()
      .toEqualTypeOf<{ session: RequestMessage }>()
  })
})
