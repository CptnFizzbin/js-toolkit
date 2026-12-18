/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { CyclicDependencyError } from "#/errors/cyclicDependencyError.ts"
import { ServiceAlreadyRegisteredError } from "#/errors/serviceAlreadyRegisteredError.ts"
import { ServiceNotFoundError } from "#/errors/serviceNotFoundError.ts"
import { SingletonCleanupError } from "#/errors/singletonCleanupError.ts"
import type { FactoryServiceRef } from "#/services/serviceRef.ts"
import { createServiceRef, createSingletonRef } from "#/services/serviceRef.ts"

import { Context } from "./context.ts"
import { ContextBuilder } from "./contextBuilder.ts"

const fooRef = createServiceRef<{ value: number }>("ctx.foo")
const barRef = createServiceRef<{ value: number }>("ctx.bar")

describe("Context", () => {
  describe("resolve()", () => {
    it("returns the instance produced by its provider", () => {
      // Arrange
      const ctx = new ContextBuilder().add(fooRef, () => ({ value: 42 })).build()

      // Act
      const result = ctx.resolve(fooRef)

      // Assert
      expect(result).toEqual({ value: 42 })
    })

    it("caches the instance so the same object is returned on every call", () => {
      // Arrange
      const ctx = new ContextBuilder().add(fooRef, () => ({ value: 1 })).build()

      // Act
      const first = ctx.resolve(fooRef)
      const second = ctx.resolve(fooRef)

      // Assert
      expect(first).toBe(second)
    })

    it("resolves transitive dependencies through the context passed to providers", () => {
      // Arrange
      const ctx = new ContextBuilder()
        .add(fooRef, () => ({ value: 7 }))
        .add(barRef, (c) => ({ value: c.resolve(fooRef).value * 2 }))
        .build()

      // Act
      const result = ctx.resolve(barRef)

      // Assert
      expect(result).toEqual({ value: 14 })
    })

    it("throws ServiceNotFoundError for an unregistered service", () => {
      // Arrange
      const ctx = new ContextBuilder().build()

      // Act & Assert
      expect(() => ctx.resolve(fooRef)).toThrow(ServiceNotFoundError)
      expect(() => ctx.resolve(fooRef)).toThrow(fooRef.serviceId)
    })

    it("throws CyclicDependencyError when two services depend on each other", () => {
      // Arrange
      const aRef = createServiceRef<object>("a")
      const bRef = createServiceRef<object>("b")
      const cRef = createServiceRef<object>("c")
      const dRef = createServiceRef<object>("d")
      const ctx = new ContextBuilder()
        .add(aRef, (c: Context) => c.resolve(dRef))
        .add(bRef, (c: Context) => c.resolve(aRef))
        .add(cRef, (c: Context) => c.resolve(bRef))
        .add(dRef, (c: Context) => c.resolve(cRef))
        .build()

      // Act & Assert
      expect(() => ctx.resolve(aRef)).toThrow(CyclicDependencyError)
      expect(() => ctx.resolve(aRef)).toThrow("a -> d -> c -> b -> a")
    })

    it("includes the cycled service id in the CyclicDependencyError message", () => {
      // Arrange
      const aRef = createServiceRef<object>("self")
      const ctx = new ContextBuilder().add(aRef, (c: Context) => c.resolve(aRef)).build()

      // Act & Assert
      expect(() => ctx.resolve(aRef)).toThrow(CyclicDependencyError)
      expect(() => ctx.resolve(aRef)).toThrow("self -> self")
    })

    it("detects cycles between factory refs in a dynamic context", () => {
      // Arrange
      const aRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.a",
        factory: (ctx) => ctx.resolve(bRef),
      })
      const bRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.b",
        factory: (ctx) => ctx.resolve(aRef),
      })
      const ctx = new Context({ dynamic: true })

      // Act & Assert
      expect(() => ctx.resolve(aRef)).toThrow(CyclicDependencyError)
      expect(() => ctx.resolve(aRef)).toThrow("cyc.a -> cyc.b -> cyc.a")
    })

    it("detects cycles in a built context with factory refs", () => {
      // Arrange
      const aRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.built.a",
        factory: (ctx) => ctx.resolve(bRef),
      })
      const bRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.built.b",
        factory: (ctx) => ctx.resolve(aRef),
      })

      // Act
      const ctx = new ContextBuilder().add(aRef).add(bRef).build()

      // Assert
      expect(() => ctx.resolve(bRef)).toThrow("cyc.built.b -> cyc.built.a -> cyc.built.b")
    })

    it("does not report a cycle for a shared dependency (diamond)", () => {
      // Arrange
      const sharedRef = createServiceRef({ id: "dia.shared", factory: () => ({ n: 1 }) })
      const leftRef = createServiceRef({
        id: "dia.left",
        deps: { shared: sharedRef },
        factory: ({ shared }) => ({ shared }),
      })
      const rightRef = createServiceRef({
        id: "dia.right",
        deps: { shared: sharedRef },
        factory: ({ shared }) => ({ shared }),
      })
      const topRef = createServiceRef({
        id: "dia.top",
        deps: { left: leftRef, right: rightRef },
        factory: ({ left, right }) => ({ left, right }),
      })

      // Act
      const top = new Context({ dynamic: true }).resolve(topRef)

      // Assert
      expect(top.left.shared).toBe(top.right.shared)
    })

    it("clears the resolution state after a cycle so a later resolve reports the same cycle", () => {
      // Arrange
      let broken = true
      const aRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.retry.a",
        factory: (ctx) => (broken ? ctx.resolve(bRef) : { ok: true }),
      })
      const bRef: FactoryServiceRef<object> = createServiceRef({
        id: "cyc.retry.b",
        factory: (ctx) => ctx.resolve(aRef),
      })
      const ctx = new ContextBuilder().add(aRef).add(bRef).build()

      // Act & Assert
      expect(() => ctx.resolve(aRef)).toThrow("cyc.retry.a -> cyc.retry.b -> cyc.retry.a")
      broken = false
      expect(ctx.resolve(aRef)).toEqual({ ok: true })
    })
  })

  describe("add()", () => {
    it("registers a factory ref, provider or instance after creation", () => {
      // Arrange
      const dbRef = createServiceRef({ id: "add.db", factory: () => ({ name: "db" }) })
      const ctx = new Context()

      // Act
      ctx.add(dbRef).add(fooRef, () => ({ value: 1 })).add(barRef, { value: 2 })

      // Assert
      expect(ctx.resolve(dbRef)).toEqual({ name: "db" })
      expect(ctx.resolve(fooRef)).toEqual({ value: 1 })
      expect(ctx.resolve(barRef)).toEqual({ value: 2 })
    })

    it("throws if the service is already registered, including dynamically", () => {
      // Arrange
      const dbRef = createServiceRef({ id: "add.dup", factory: () => ({}) })
      const ctx = new Context({ dynamic: true })
      ctx.resolve(dbRef)

      // Act / Assert
      expect(() => ctx.add(dbRef)).toThrow(ServiceAlreadyRegisteredError)
    })

    it("throws for a ref without a factory and no provider", () => {
      // Act / Assert
      // @ts-expect-error -- a ref without a factory needs a provider
      expect(() => new Context().add(fooRef)).toThrow("No provider or instance provided")
    })
  })

  describe("ContextBuilder.from()", () => {
    it("returns a builder with the context's registrations that does not affect the original", () => {
      // Arrange
      const ctx = new ContextBuilder()
        .add(fooRef, () => ({ value: 1 }))
        .build()

      // Act
      const edited = ContextBuilder.from(ctx)
        .addOrReplace(fooRef, () => ({ value: 2 }))
        .add(barRef, () => ({ value: 3 }))
        .build()

      // Assert
      expect(edited.resolve(fooRef)).toEqual({ value: 2 })
      expect(edited.resolve(barRef)).toEqual({ value: 3 })
      expect(ctx.resolve(fooRef)).toEqual({ value: 1 })
      expect(ctx.serviceIds).toEqual([fooRef.serviceId])
    })

    it("does not carry over cached instances", () => {
      // Arrange
      const ctx = new ContextBuilder().add(fooRef, () => ({ value: 1 })).build()
      const original = ctx.resolve(fooRef)

      // Act
      const edited = ContextBuilder.from(ctx).build()

      // Assert
      expect(edited.resolve(fooRef)).not.toBe(original)
    })

    it("throws when adding an already registered ref", () => {
      const ctx = new ContextBuilder().add(fooRef, () => ({ value: 1 })).build()

      expect(() => ContextBuilder.from(ctx).add(fooRef, () => ({ value: 2 }))).toThrow(ServiceAlreadyRegisteredError)
    })
  })

  describe("resolveAll()", () => {
    it("constructs every registered service", () => {
      // Arrange
      let fooCalled = false
      let barCalled = false
      const ctx = new ContextBuilder()
        .add(fooRef, () => {
          fooCalled = true
          return { value: 1 }
        })
        .add(barRef, () => {
          barCalled = true
          return { value: 2 }
        })
        .build()

      // Act
      ctx.resolveAll()

      // Assert
      expect(fooCalled).toBe(true)
      expect(barCalled).toBe(true)
    })

    it("does not throw when there are no registered services", () => {
      // Arrange
      const ctx = new ContextBuilder().build()

      // Act & Assert
      expect(() => ctx.resolveAll()).not.toThrow()
    })

    it("throws an aggregated error listing dependencies that are missing", () => {
      // Arrange
      const aRef = createServiceRef<object>("ServiceA")
      const bRef = createServiceRef<object>("ServiceB")
      const cRef = createServiceRef<object>("ServiceC")
      const dRef = createServiceRef<object>("ServiceD")

      const ctx = new ContextBuilder()
        .add(fooRef, (c: Context) => c.resolve(aRef))
        .add(cRef, (c: Context) => c.resolve(bRef))
        .add(dRef, (c: Context) => c.resolve(aRef))
        .build()

      // Act & Assert
      expect(() => ctx.resolveAll()).toThrow(/ServiceA, ServiceB/)
    })

    it("rethrows a CyclicDependencyError instead of aggregating it", () => {
      // Arrange
      const aRef = createServiceRef<object>("a")
      const bRef = createServiceRef<object>("b")
      const ctx = new ContextBuilder()
        .add(aRef, (c: Context) => c.resolve(bRef))
        .add(bRef, (c: Context) => c.resolve(aRef))
        .build()

      // Act & Assert
      expect(() => ctx.resolveAll()).toThrow(CyclicDependencyError)
    })

    it("resolves a deep chain of dependencies regardless of registration order", () => {
      // Arrange
      const aRef = createServiceRef({
        id: "ctx.chain.a",
        factory: () => ({ value: 1 }),
      })
      const bRef = createServiceRef({
        id: "ctx.chain.b",
        deps: { a: aRef },
        factory: ({ a }) => ({ value: a.value + 1 }),
      })
      const cRef = createServiceRef({
        id: "ctx.chain.c",
        deps: { b: bRef },
        factory: ({ b }) => ({ value: b.value + 1 }),
      })
      const dRef = createServiceRef({
        id: "ctx.chain.d",
        deps: { c: cRef },
        factory: ({ c }) => ({ value: c.value + 1 }),
      })
      const orderings = [
        [aRef, bRef, cRef, dRef],
        [dRef, cRef, bRef, aRef],
        [cRef, aRef, dRef, bRef],
      ]

      for (const order of orderings) {
        const builder = new ContextBuilder()
        order.forEach((ref) => builder.add(ref))
        const ctx = builder.build()

        // Act
        ctx.resolveAll()

        // Assert
        expect(ctx.resolve(dRef)).toEqual({ value: 4 })
      }
    })

    it("resolves a service graph with multiple independent branches merging into a shared dependency", () => {
      // Arrange
      const rootRef = createServiceRef({
        id: "ctx.tree.root",
        factory: () => ({ value: 10 }),
      })
      const leftRef = createServiceRef({
        id: "ctx.tree.left",
        deps: { root: rootRef },
        factory: ({ root }) => ({ value: root.value + 1 }),
      })
      const rightRef = createServiceRef({
        id: "ctx.tree.right",
        deps: { root: rootRef },
        factory: ({ root }) => ({ value: root.value + 2 }),
      })
      const topRef = createServiceRef({
        id: "ctx.tree.top",
        deps: { left: leftRef, right: rightRef },
        factory: ({ left, right }) => ({ value: left.value + right.value }),
      })
      const ctx = new ContextBuilder()
        .add(rootRef)
        .add(leftRef)
        .add(rightRef)
        .add(topRef)
        .build()

      // Act
      ctx.resolveAll()

      // Assert
      expect(ctx.resolve(topRef)).toEqual({ value: 23 })
    })
  })

  describe("dynamic context", () => {
    it("resolves unregistered factory refs and their deps like a built context", () => {
      // Arrange
      const dynDbRef = createSingletonRef({ id: "dyn.db", factory: () => ({ name: "db" }) })
      const repoRef = createServiceRef({
        id: "dyn.repo",
        deps: { db: dynDbRef },
        factory: ({ db }) => ({ db }),
      })
      const built = new ContextBuilder().add(repoRef).build()
      const dynamic = new Context({ dynamic: true })

      // Act
      const viaBuilder = built.resolve(repoRef)
      const viaDynamic = dynamic.resolve(repoRef)

      // Assert
      expect(viaDynamic).toEqual(viaBuilder)
      expect(dynamic.resolve(repoRef)).toBe(viaDynamic)
      expect(viaDynamic.db).toBe(viaBuilder.db)
      expect(dynamic.serviceIds).toEqual(built.serviceIds)
    })

    it("is the default for new, built and test contexts, and can be disabled", () => {
      // Arrange
      const dbRef = createServiceRef({ id: "dyn.default", factory: () => ({ n: 1 }) })

      // Act / Assert
      expect(new Context().resolve(dbRef)).toEqual({ n: 1 })
      expect(new ContextBuilder().build().resolve(dbRef)).toEqual({ n: 1 })
      expect(() => new Context({ dynamic: false }).resolve(dbRef)).toThrow(ServiceNotFoundError)
    })

    it("still throws for refs without a factory", () => {
      // Arrange
      const ctx = new Context({ dynamic: true })

      // Act / Assert
      expect(() => ctx.resolve(fooRef)).toThrow(ServiceNotFoundError)
    })
  })

  describe("cleanup()", () => {
    type Service = { name: string }

    it("calls the ref's cleanup with the instance, dependents before dependencies, skipping refs without a hook", async () => {
      // Arrange
      const calls: string[] = []
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.db",
        factory: () => ({ name: "db" }),
        cleanup: async (s) => void calls.push(s.name),
      })
      const repoRef = createServiceRef<Service>({
        id: "ctx.cleanup.repo",
        deps: { db: dbRef },
        factory: () => ({ name: "repo" }),
        cleanup: async (s) => void calls.push(s.name),
      })
      const ctx = new ContextBuilder().add(repoRef).add(fooRef, () => ({ value: 1 })).build()
      ctx.resolve(repoRef)
      ctx.resolve(fooRef)

      // Act
      await ctx.cleanup()

      // Assert
      expect(calls).toEqual(["repo", "db"])
    })

    it("runs cleanup when a context declared with `await using` goes out of scope", async () => {
      // Arrange
      let count = 0
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.using",
        factory: () => ({ name: "db" }),
        cleanup: async () => void count++,
      })

      // Act
      {
        await using ctx = new ContextBuilder().add(dbRef).build()
        ctx.resolve(dbRef)
        expect(count).toBe(0)
      }

      // Assert
      expect(count).toBe(1)
    })

    it("only cleans up services that were instantiated, once", async () => {
      // Arrange
      let count = 0
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.once",
        factory: () => ({ name: "db" }),
        cleanup: async () => void count++,
      })
      const ctx = new ContextBuilder().add(dbRef).build()

      // Act
      await ctx.cleanup()
      ctx.resolve(dbRef)
      await ctx.cleanup()
      await ctx.cleanup()

      // Assert
      expect(count).toBe(1)
    })

    it("honors a cleanup declared on a ref registered with an instance", async () => {
      // Arrange
      let cleaned: Service | undefined
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.instance",
        cleanup: async (s) => void (cleaned = s),
      })
      const instance = { name: "db" }
      const ctx = new ContextBuilder().add(dbRef, instance).build()
      ctx.resolve(dbRef)

      // Act
      await ctx.cleanup()

      // Assert
      expect(cleaned).toBe(instance)
    })

    it("runs every hook and aggregates failures", async () => {
      // Arrange
      const calls: string[] = []
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.ok",
        factory: () => ({ name: "db" }),
        cleanup: async (s) => void calls.push(s.name),
      })
      const repoRef = createServiceRef<Service>({
        id: "ctx.cleanup.fail",
        factory: () => ({ name: "repo" }),
        cleanup: () => Promise.reject(new Error("boom")),
      })
      const ctx = new ContextBuilder().add(dbRef).add(repoRef).build()
      ctx.resolve(dbRef)
      ctx.resolve(repoRef)

      // Act / Assert
      await expect(ctx.cleanup()).rejects.toThrow("boom")
      expect(calls).toEqual(["db"])
    })

    it("honors hooks of refs registered dynamically or through Context.add", async () => {
      // Arrange
      const calls: string[] = []
      const dbRef = createServiceRef<Service>({
        id: "ctx.cleanup.dynamic.db",
        factory: () => ({ name: "db" }),
        cleanup: async (s) => void calls.push(s.name),
      })
      const cacheRef = createServiceRef<Service>({
        id: "ctx.cleanup.dynamic.cache",
        cleanup: async (s) => void calls.push(s.name),
      })
      const ctx = new Context().add(cacheRef, { name: "cache" })
      ctx.resolve(dbRef)
      ctx.resolve(cacheRef)

      // Act
      await ctx.cleanup()

      // Assert
      expect(calls).toEqual(["cache", "db"])
    })

    it("denies a singleton-scope ref with a cleanup hook on Context.add", () => {
      // Arrange
      const ref = createServiceRef<Service, "singleton">({
        id: "ctx.cleanup.singleton",
        scope: "singleton",
        cleanup: async () => {},
      })

      // Act / Assert
      expect(() => new Context().add(ref, { name: "x" })).toThrow(SingletonCleanupError)
    })
  })
})
