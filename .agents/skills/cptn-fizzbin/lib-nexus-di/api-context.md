# Resolving — `Context`

- `ctx.resolve(ref)` → singleton for that context. Throws `ServiceNotFoundError`
  (has `serviceId`), `CyclicDependencyError`, or `ServiceScopeError`.
- `new Context()`, built contexts and `TestContext` are dynamic by default
  (`dynamic: false` opts out): they resolve factory refs (and their deps)
  without prior registration, equivalent to `new ContextBuilder().add(ref).build()`.
  Refs without
  a factory still throw `ServiceNotFoundError`; scope checks still apply.
- `ContextBuilder.from(ctx)` returns a `ContextBuilder` seeded with a copy of the context's
  registrations and scopes (e.g. `ContextBuilder.from(ctx).addScope("request").build()`);
  cached instances aren't carried over. `ContextBuilder.addScope` aliases
  `scope`; `ContextBuilder.addOrReplace` overrides a single ref without
  replacing its dependencies.
- Ref type guards: `isFactoryRef`, `isIdentifiedRef`, `hasDeps`,
  `isRefInScope(ref, scope)`, `isSingletonRef`.
- `ctx.resolveAll()` eagerly constructs everything (returns `this`); use at
  startup to fail fast. Missing registrations are aggregated into one
  `Error("Missing services: ...")`.
- `ctx.serviceIds` lists registered ids. `resolve` is pre-bound, so
  `const { resolve } = ctx` works.

## Cleanup

- Declare cleanup on the ref:
  `createServiceRef({ id, factory, cleanup: (svc) => svc.close() })`.
  `await ctx.cleanup()` calls each ref's `cleanup(service): Promise<void>` for
  every service the context has instantiated (reverse construction order, so
  dependents first). Cleaned services are evicted from the cache. All hooks run
  even if one fails; errors are then thrown as an `AggregateError` (or
  rethrown as-is if only one).
- Singleton refs (`createSingletonRef`) may not declare `cleanup` (type error;
  registering one via `ContextBuilder.add` throws
  `SingletonCleanupError`) and are never cleaned up.
- `Context` implements `Symbol.asyncDispose`:
  `await using ctx = builder.build()` runs `ctx.cleanup()` on scope exit (needs
  `ESNext.Disposable` in tsconfig `lib`).
- Contexts from `ContextBuilder.build()` are also cleaned up automatically on
  process `beforeExit` unless `cleanup()` already ran.
- `ctx.on(ContextEvent.cleanup, handler)` runs `handler` (sync or async) at the
  start of `cleanup()`; returns an unsubscribe function.
- Hooks also run on instances passed to `add(ref, instance)`. Don't register a
  shared instance (e.g. `.add(dbRef, appCtx.resolve(dbRef))`) of a ref that
  declares `cleanup` in any context from `ContextBuilder.build()` (all are
  cleaned up on exit); give the shared resource's ref no `cleanup` hook and
  manage its lifecycle outside the context.

## Errors

| Error                           | Thrown by                       | When                                                       |
|---------------------------------|---------------------------------|------------------------------------------------------------|
| `ServiceAlreadyRegisteredError` | `ContextBuilder.add`            | Same `serviceId` registered twice                          |
| `ServiceScopeError`             | `add`, `Context.resolve`        | Ref's scope not available                                  |
| `DependencyScopeError`          | `ContextBuilder.add`            | A declared dep is outside the ref's scope and `"global"`   |
| `MissingDependenciesError`      | `ContextBuilder.build`          | Declared deps not registered; `.missing: MissingDependency[]` |
| `ServiceNotFoundError`          | `Context.resolve`               | Ref not registered; `.serviceId`                           |
| `CyclicDependencyError`         | `Context.resolve`               | Services depend on each other in a cycle                   |
| `SingletonCleanupError`         | `ContextBuilder.add`, `addOrReplace` | Singleton ref declares `cleanup`; `.serviceId`          |
