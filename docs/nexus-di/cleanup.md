---
order: 4
---

# Cleaning up

Part of [`@cptn-fizzbin/nexus-di`](index.md).

```ts
const dbRef = createServiceRef({
  id: "db",
  factory: () => new Db(),
  cleanup: (db) => db.close(),
})

await ctx.cleanup()
```

A ref may declare `cleanup(service): Promise<void>` next to its factory.
`ctx.cleanup()` calls it for every service the context has instantiated,
dependents before their dependencies, and never constructs anything new. Cleaned
services are evicted, so resolving one again builds a fresh instance. Every hook
runs even if one fails; the failures are then thrown as an `AggregateError` (or
rethrown as-is when there is only one).

`Context` implements `Symbol.asyncDispose`, so `await using ctx = builder.build()`
runs `ctx.cleanup()` when the scope exits.

Subscribe with `ctx.on(ContextEvent.cleanup, handler)` to run code at cleanup; it
returns an unsubscribe function.

## Automatic cleanup on exit

Every context from `ContextBuilder.build()` is also cleaned up automatically on the
process's `beforeExit` event, unless `ctx.cleanup()` already ran. `beforeExit` does not fire
on `process.exit()` or fatal signals; call `ctx.cleanup()` yourself in signal handlers.
Failures are reported to the builder's `logger`.

[`@cptn-fizzbin/nexus-di-express`](express/index.md) additionally cleans up each
request's context when the response closes.

## Singletons and shared instances

Singleton-scope refs are shared by every context, so they may not declare
`cleanup`: it is a type error for `createSingletonRef`, and
`ContextBuilder.add()` throws `SingletonCleanupError` for any singleton-scope ref
that has one. They are never cleaned up by a context. A hook also runs on an
instance registered with `add(ref, instance)`, so don't register a shared
instance of a ref that declares `cleanup` in any context from `build()`: every
such context is cleaned up, including automatically on exit.
