/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, expectTypeOf, it } from "vitest"

import { DependencyScopeError } from "#/errors/dependencyScopeError.ts"
import { ServiceScopeError } from "#/errors/serviceScopeError.ts"
import type { BasicServiceRef, ServiceDeps } from "#/services/serviceRef.ts"
import { createServiceRef } from "#/services/serviceRef.ts"
import { TestContext } from "#test-utils/testContext.ts"

import type { Context } from "./context.ts"
import { ContextBuilder } from "./contextBuilder.ts"

type Db = { query: () => string }
type RequestInfo = { id: string }

const globalRef = createServiceRef<Db>({
  id: "db",
  factory: () => ({ query: () => "result" }),
})

const requestRef = createServiceRef<RequestInfo, "request">({
  id: "request.info",
  scope: "request",
  factory: () => ({ id: "req-1" }),
})

const requestRefNoFactory = createServiceRef<RequestInfo, "request">({
  id: "request.info.plain",
  scope: "request",
})

const sessionRef = createServiceRef<{ user: string }, "session">({
  id: "session",
  scope: "session",
  factory: () => ({ user: "alice" }),
})

class GlobalService {
  public static readonly ref = createServiceRef({
    id: GlobalService.name,
    factory: (ctx) => new GlobalService({
      db: ctx.resolve(globalRef),
    }),
  })

  readonly db: Db

  constructor(deps: {
    db: Db
  }) {
    this.db = deps.db
  }
}

class RequestService {
  public static readonly ref = createServiceRef({
    id: RequestService.name,
    scope: "request",
    factory: (ctx) => new RequestService({
      db: ctx.resolve(globalRef),
      info: ctx.resolve(requestRef),
    }),
  })

  readonly db: Db
  readonly info: RequestInfo

  constructor(deps: { db: Db; info: RequestInfo }) {
    this.db = deps.db
    this.info = deps.info
  }
}

describe("scopes", () => {
  describe("createServiceRef", () => {
    it("defaults the scope to 'global'", () => {
      expect(globalRef.serviceScope).toBe("global")
      expectTypeOf(globalRef.serviceScope).toEqualTypeOf<"global">()
    })

    it("only creates global refs from the string forms", () => {
      expectTypeOf(createServiceRef<Db>("plain").serviceScope).toEqualTypeOf<"global">()
      expect(createServiceRef<Db>("plain").serviceScope).toBe("global")
      expect(createServiceRef("with-factory", () => ({ id: "x" })).serviceScope).toBe("global")

      // @ts-expect-error - the string form cannot set a scope
      createServiceRef<Db, "request">("plain")
    })

    it("uses the provided scope", () => {
      expect(requestRef.serviceScope).toBe("request")
      expectTypeOf(requestRef.serviceScope).toEqualTypeOf<"request">()
    })
  })

  describe("new ContextBuilder()", () => {
    it("is typed with the 'global' scope", () => {
      expectTypeOf(new ContextBuilder()).toEqualTypeOf<ContextBuilder<"global" | "singleton">>()
      expectTypeOf(new ContextBuilder().build()).toEqualTypeOf<Context<"global" | "singleton">>()
    })

    it("allows adding 'global' service refs", () => {
      const ctx = new ContextBuilder().add(globalRef).add(GlobalService.ref).build()
      expect(ctx.resolve(GlobalService.ref).db).toBe(ctx.resolve(globalRef))
    })

    it("does not allow adding 'request' service refs", () => {
      // @ts-expect-error - 'request' scope is not available on a global builder
      expect(() => new ContextBuilder().add(requestRef)).toThrow(ServiceScopeError)
      // @ts-expect-error - 'request' scope is not available on a global builder
      expect(() => new ContextBuilder().add(requestRefNoFactory, { id: "req" })).toThrow(ServiceScopeError)
      // @ts-expect-error - 'request' scope is not available on a global builder
      expect(() => new ContextBuilder().add(requestRefNoFactory, () => ({ id: "req" }))).toThrow(ServiceScopeError)
      // @ts-expect-error - 'request' scope is not available on a global builder
      expect(() => new ContextBuilder().add(RequestService.ref)).toThrow(ServiceScopeError)
    })

    it("does not allow resolving 'request' service refs from the built context", () => {
      const ctx = new ContextBuilder().build()

      // @ts-expect-error - 'request' scope is not available on a global context
      expect(() => ctx.resolve(requestRef)).toThrow(ServiceScopeError)
    })

    it("checks the scope at runtime before looking up the service", () => {
      const ctx = new ContextBuilder().build()
      const resolveUntyped = ctx.resolve as (ref: object) => unknown

      expect(() => resolveUntyped(requestRef)).toThrow(
        expect.objectContaining({
          serviceId: "request.info",
          serviceScope: "request",
          allowedScopes: ["global", "singleton"],
        }),
      )
    })

    it("treats refs without a scope as global at runtime", () => {
      const unscopedRef: BasicServiceRef<Db> = {
        name: "unscoped",
        serviceId: "unscoped",
        $__type: "serviceRef",
      }

      const ctx = new ContextBuilder().add(unscopedRef, { query: () => "unscoped" }).build()

      expect(ctx.resolve(unscopedRef).query()).toBe("unscoped")
    })
  })

  describe("new ContextBuilder().scope('request')", () => {
    it("is typed with the 'global' and 'request' scopes", () => {
      const builder = new ContextBuilder().scope("request")
      expectTypeOf(builder).toEqualTypeOf<ContextBuilder<"global" | "singleton" | "request">>()
      expectTypeOf(builder.build()).toEqualTypeOf<Context<"global" | "singleton" | "request">>()
    })

    it("allows adding 'global' and 'request' service refs", () => {
      const ctx = new ContextBuilder()
        .scope("request")
        .add(globalRef)
        .add(GlobalService.ref)
        .add(requestRef)
        .add(RequestService.ref)
        .build()

      expect(ctx.resolve(globalRef).query()).toBe("result")
      expect(ctx.resolve(requestRef).id).toBe("req-1")
      expect(ctx.resolve(RequestService.ref).info).toBe(ctx.resolve(requestRef))
      expect(ctx.resolve(RequestService.ref).db).toBe(ctx.resolve(globalRef))
    })

    it("allows adding 'request' refs with an instance or provider", () => {
      const instanceCtx = new ContextBuilder()
        .scope("request")
        .add(requestRefNoFactory, { id: "instance" })
        .build()
      expect(instanceCtx.resolve(requestRefNoFactory).id).toBe("instance")

      const providerCtx = new ContextBuilder()
        .scope("request")
        .add(globalRef)
        .add(requestRefNoFactory, (ctx) => {
          expectTypeOf(ctx).toEqualTypeOf<Context<"global" | "singleton" | "request">>()
          return { id: ctx.resolve(globalRef).query() }
        })
        .build()
      expect(providerCtx.resolve(requestRefNoFactory).id).toBe("result")
    })

    it("does not allow adding service refs from other scopes", () => {
      const builder = new ContextBuilder().scope("request")

      // @ts-expect-error - 'session' scope is not available on a request builder
      expect(() => builder.add(sessionRef)).toThrow(ServiceScopeError)
    })

    it("does not allow resolving service refs from other scopes", () => {
      const ctx = new ContextBuilder().scope("request").build()

      // @ts-expect-error - 'session' scope is not available on a request context
      expect(() => ctx.resolve(sessionRef)).toThrow(ServiceScopeError)
    })

    it("widens the scopes of the original builder, since it returns the same instance", () => {
      const globalBuilder = new ContextBuilder()
      const requestBuilder = globalBuilder.scope("request")

      expect(requestBuilder).toBe(globalBuilder)
      expect(() => globalBuilder.add(requestRef as never)).not.toThrow()
    })

    it("supports adding multiple scopes", () => {
      const ctx = new ContextBuilder()
        .scope("request", "session")
        .add(requestRef)
        .add(sessionRef)
        .build()

      expectTypeOf(ctx).toEqualTypeOf<Context<"global" | "singleton" | "request" | "session">>()
      expect(ctx.resolve(sessionRef).user).toBe("alice")
    })

    it("keeps the original builder unchanged when cloned first", () => {
      const globalBuilder = new ContextBuilder().add(globalRef)
      const requestBuilder = globalBuilder.clone().scope("request").add(requestRef)

      expect(requestBuilder).not.toBe(globalBuilder)
      expect(globalBuilder.build().serviceIds).toEqual(["db"])
      expect(requestBuilder.build().serviceIds).toEqual(["db", "request.info"])
      // @ts-expect-error - 'request' scope is not available on a global builder
      expect(() => globalBuilder.add(requestRef)).toThrow(ServiceScopeError)
    })
  })

  describe("ContextBuilder.from()", () => {
    it("adds scopes via the builder, with a fresh cache", () => {
      const base = new ContextBuilder().add(globalRef).build()
      const first = base.resolve(globalRef)
      const scoped = ContextBuilder.from(base).addScope("request").add(requestRef).build()

      expectTypeOf(scoped).toEqualTypeOf<Context<"global" | "singleton" | "request">>()
      expect(scoped).not.toBe(base)
      expect(scoped.resolve(requestRef).id).toBe("req-1")
      expect(scoped.resolve(globalRef)).not.toBe(first)
      expect(base.serviceIds).toEqual(["db"])
      // @ts-expect-error - 'request' scope is not available on the original context
      expect(() => base.resolve(requestRef)).toThrow(ServiceScopeError)
    })

    it("keeps the scopes, so scoped refs can be added to the builder", () => {
      const scopedCtx = new ContextBuilder().scope("request").add(requestRef).build()
      const ctx = ContextBuilder.from(scopedCtx).add(globalRef).build()

      expect(ctx.serviceIds).toEqual(["request.info", "db"])
      expect(ctx.resolve(requestRef).id).toBe("req-1")
    })
  })

  describe("TestContext", () => {
    it("accepts refs of any scope by default", () => {
      const ctx = new TestContext().add(requestRefNoFactory, { id: "test" })

      expect(ctx.resolve(requestRefNoFactory).id).toBe("test")
    })

    it("enforces the scopes passed to the constructor", () => {
      const ctx = new TestContext(new Map(), ["request"])

      expect(() => ctx.add(requestRefNoFactory, { id: "test" })).not.toThrow()
      expect(() => ctx.add(sessionRef, { user: "bob" })).toThrow(ServiceScopeError)
      expect(() => ctx.resolve(sessionRef)).toThrow(ServiceScopeError)
    })

    it("keeps the scopes of a wrapped context", () => {
      const ctx = TestContext.wrap(new ContextBuilder().build())

      // @ts-expect-error - 'request' scope is not available on a global context
      expect(() => ctx.add(requestRefNoFactory, { id: "test" })).toThrow(ServiceScopeError)
      expect(() => ctx.clone().add(globalRef, { query: () => "test" })).not.toThrow()
      // @ts-expect-error - 'request' scope is not available on a global context
      expect(() => ctx.clone().add(requestRef, { id: "test" })).toThrow(ServiceScopeError)
    })
  })

  describe("declared deps", () => {
    // Simulates refs whose deps bypassed the compile-time scope check (e.g. untyped JS callers).
    const unchecked = <TScope extends string = "global">(deps: object) => deps as ServiceDeps<TScope>

    it("allows deps in the ref's own scope and the global scope", () => {
      const ref = createServiceRef({
        id: "deps.request",
        scope: "request",
        deps: { db: globalRef, info: requestRef },
        factory: ({ db, info }) => ({ db, info }),
      })

      const ctx = new ContextBuilder()
        .scope("request")
        .add(globalRef)
        .add(requestRef)
        .add(ref)
        .build()

      expect(ctx.resolve(ref).info).toBe(ctx.resolve(requestRef))
    })

    it("rejects a global ref that depends on a scoped ref at runtime", () => {
      const ref = createServiceRef({
        id: "deps.global",
        deps: unchecked({ info: requestRef }),
        factory: () => ({}),
      })

      expect(() => new ContextBuilder().scope("request").add(requestRef).add(ref)).toThrow(
        expect.objectContaining({
          serviceId: "deps.global",
          serviceScope: "global",
          dependencyId: "request.info",
          dependencyScope: "request",
        }),
      )
    })

    it("rejects a scoped ref that depends on a sibling scope at runtime", () => {
      const ref = createServiceRef({
        id: "deps.request.session",
        scope: "request",
        deps: unchecked<"request">({ session: sessionRef }),
        factory: () => ({}),
      })

      expect(() => new ContextBuilder().scope("request", "session").add(ref))
        .toThrow(DependencyScopeError)
    })

    it("does not check dep scopes when the ref is registered with an instance", () => {
      const ref = createServiceRef({
        id: "deps.global.instance",
        deps: unchecked({ info: requestRef }),
        factory: () => ({}),
      })

      expect(() => new ContextBuilder().add(ref, {})).not.toThrow()
    })
  })

  describe("Context", () => {
    it("a context with more scopes can be used where fewer scopes are expected", () => {
      expectTypeOf<Context<"global" | "request">>().toExtend<Context<"global">>()
      expectTypeOf<Context<"global">>().not.toExtend<Context<"global" | "request">>()
    })
  })

  describe("service factories", () => {
    it("receive a global context that cannot resolve 'request' service refs", () => {
      createServiceRef<Db>({
        id: "factory.global",
        factory: (ctx) => {
          expectTypeOf(ctx).toEqualTypeOf<Context<"global" | "singleton">>()
          // @ts-expect-error - 'request' scope is not available on Context<"global">
          ctx.resolve(requestRef)
          return ctx.resolve(globalRef)
        },
      })

      new ContextBuilder().add(globalRef, (ctx) => {
        // @ts-expect-error - 'request' scope is not available on Context<"global">
        ctx.resolve(requestRef)
        return { query: () => "" }
      })
    })

    it("receive a request context that can resolve 'global' and 'request' service refs", () => {
      const combinedRef = createServiceRef<{ db: Db; info: RequestInfo }, "request">({
        id: "factory.request",
        scope: "request",
        factory: (ctx) => {
          expectTypeOf(ctx).toEqualTypeOf<Context<"global" | "singleton" | "request">>()
          return {
            db: ctx.resolve(globalRef),
            info: ctx.resolve(requestRef),
          }
        },
      })

      const ctx = new ContextBuilder()
        .scope("request")
        .add(globalRef)
        .add(requestRef)
        .add(combinedRef)
        .build()

      expect(ctx.resolve(combinedRef).info).toBe(ctx.resolve(requestRef))
    })

    it("class constructors typed with Context<'global'> cannot resolve 'request' service refs", () => {
      class BadService {
        constructor(ctx: Context<"global">) {
          // @ts-expect-error - 'request' scope is not available on Context<"global">
          ctx.resolve(requestRef)
        }
      }

      expect(BadService).toBeDefined()
    })
  })
})
