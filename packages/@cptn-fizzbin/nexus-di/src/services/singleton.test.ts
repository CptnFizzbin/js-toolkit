/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, expectTypeOf, it, vi } from "vitest"

import { ContextBuilder } from "#/context/contextBuilder.ts"
import { DependencyScopeError } from "#/errors/dependencyScopeError.ts"
import { SingletonCleanupError } from "#/errors/singletonCleanupError.ts"

import { createServiceRef, createSingletonRef } from "./serviceRef.ts"

describe("singleton scope", () => {
  it("creates refs in the singleton scope with a cached factory", () => {
    const factory = vi.fn(() => ({ n: 1 }))
    const ref = createSingletonRef({ id: "single", factory })

    expect(ref.serviceScope).toBe("singleton")
    expectTypeOf(ref.serviceScope).toEqualTypeOf<"singleton">()

    const first = new ContextBuilder().add(ref).build().resolve(ref)
    const second = new ContextBuilder().add(ref).build().resolve(ref)

    expect(first).toBe(second)
    expect(factory).toHaveBeenCalledTimes(1)
  })

  it("is available in a default builder and resolved with deps", () => {
    const dep = createSingletonRef({ id: "a", factory: () => ({ a: 1 }) })
    const b = createSingletonRef({
      id: "b",
      deps: { a: dep },
      factory: ({ a }) => ({ b: a.a + 1 }),
    })

    expect(new ContextBuilder().add(dep).add(b).build().resolve(b)).toEqual({ b: 2 })
  })

  it("auto-registers unregistered singletons and their deps on resolve", () => {
    const dep = createSingletonRef({ id: "a", factory: () => ({ a: 1 }) })
    const b = createSingletonRef({
      id: "b",
      deps: { a: dep },
      factory: ({ a }) => ({ b: a.a + 1 }),
    })

    expect(new ContextBuilder().build().resolve(b)).toEqual({ b: 2 })
  })

  it("auto-registers singleton refs created on the fly, with their deps", () => {
    const rootRef = createSingletonRef({ id: "root", factory: () => ({ child: (label: string) => ({ label }) }) })
    const childRef = (label: string) => createSingletonRef({
      id: `child.${label}`,
      deps: { root: rootRef },
      factory: ({ root }) => root.child(label),
    })
    const owner = createSingletonRef({ id: "owner", deps: { c: childRef("owner") }, factory: () => ({}) })

    const ctx = new ContextBuilder().add(owner).build()

    expect(ctx.resolve(childRef("app"))).toEqual({ label: "app" })
  })

  it("lets global services depend on singletons", () => {
    const dep = createSingletonRef({ id: "a", factory: () => ({ a: 1 }) })
    const g = createServiceRef({
      id: "g",
      deps: { a: dep },
      factory: ({ a }) => ({ g: a.a }),
    })

    expect(new ContextBuilder().add(dep).add(g).build().resolve(g)).toEqual({ g: 1 })
  })

  it("lets custom scoped services depend on singletons", () => {
    const dep = createSingletonRef({ id: "a", factory: () => ({ a: 1 }) })
    const r = createServiceRef({
      id: "r",
      scope: "request",
      deps: { a: dep },
      factory: ({ a }) => ({ r: a.a }),
    })

    expect(new ContextBuilder().scope("request").add(dep).add(r).build().resolve(r)).toEqual({ r: 1 })
  })

  it("rejects singletons depending on global services at compile time and runtime", () => {
    const g = createServiceRef({ id: "g", factory: () => ({}) })

    createSingletonRef({
      id: "bad",
      // @ts-expect-error - singletons may only depend on singletons
      deps: { g },
      factory: () => ({}),
    })

    const unchecked = createSingletonRef({
      id: "bad2",
      deps: { g } as never,
      factory: () => ({}),
    })

    expect(() => new ContextBuilder().add(g).add(unchecked)).toThrow(DependencyScopeError)
  })

  it("does not allow changing the scope", () => {
    // @ts-expect-error - no scope option
    createSingletonRef({ id: "x", scope: "global", factory: () => ({}) })
  })

  it("has no cleanup option at compile time", () => {
    createSingletonRef({
      id: "closable",
      factory: () => ({}),
      // @ts-expect-error - singletons are shared by every context, so they have no cleanup hook
      cleanup: async () => {},
    })
  })

  it("rejects registering a singleton-scope ref that declares a cleanup hook", () => {
    const ref = createServiceRef<object, "singleton">({
      id: "closable-singleton",
      scope: "singleton",
      factory: () => ({}),
      cleanup: async () => {},
    })

    expect(() => new ContextBuilder().add(ref)).toThrow(SingletonCleanupError)
    expect(() => new ContextBuilder().add(ref, {})).toThrow(SingletonCleanupError)
  })
})
