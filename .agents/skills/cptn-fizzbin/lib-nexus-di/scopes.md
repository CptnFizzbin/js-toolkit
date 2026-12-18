# Scopes

> Examples assume the refs from the Quick start in [SKILL.md](SKILL.md).

Every ref has a scope, default `"global"` (`SCOPE_GLOBAL`). A scope is a string
label on a ref (`serviceScope`). Scopes stop long-lived services from capturing
short-lived ones (e.g. a global service holding a per-request object).

`new ContextBuilder()` only accepts global refs; `.scope("request")` widens the
**same** builder (in place) to also accept `"request"` refs. A factory in scope
`S` receives `ScopedContext<S>` = `Context<S | "global">`, and its `deps` may
only be in `S` or `"global"` (compile error naming the dep;
`DependencyScopeError` at `add()`).

```ts
import { ContextBuilder, createServiceRef } from "@cptn-fizzbin/nexus-di"

interface RequestInfo { id: string | undefined }

const requestInfoRef = createServiceRef<RequestInfo, "request">({
  id: "request.info",
  scope: "request",
})

const auditRef = createServiceRef({
  id: "service.request-audit",
  scope: "request",
  deps: { db: dbRef, info: requestInfoRef },
  factory: ({ db, info }) => new AuditService(db, info),
})

new ContextBuilder()            // ContextBuilder<"global">
  .add(requestInfoRef, { id: "abc" }) // ❌ type error — "request" not available

const ctx = new ContextBuilder()
  .scope("request")             // same builder, retyped: ContextBuilder<"global" | "request">
  .add(dbRef)
  .add(requestInfoRef, { id: "abc" })
  .add(auditRef)
  .build()                      // Context<"global" | "request">
```

## Rules

- A bare string id (`createServiceRef("id")`) always creates a global ref; use
  the options form to set a scope. When there's no factory, pass both type
  args: `createServiceRef<T, "request">(...)`.
- `.scope(...scopes)` accepts several scopes and modifies the builder in place
  (returns the same instance); `.clone()` first to keep the original.
- A factory in scope `S` gets `ScopedContext<S>` (`Context<S | "global">`), so
  a global factory cannot `ctx.resolve()` a request ref (type error).
- `deps` may only reference refs in the ref's own scope or `"global"`.
  Violations are a compile error (`Dependency "x" has scope "request", but a
  "global" service can only depend on "global" services`) and, for untyped
  callers, a `DependencyScopeError` from `ContextBuilder.add()` (fields:
  `serviceId`, `serviceScope`, `dependencyId`, `dependencyScope`).
- `Context<"global" | "request">` is assignable to `Context<"global">`, not
  vice versa.
- At runtime `ContextBuilder.add()` and `Context.resolve()` throw
  `ServiceScopeError` (fields: `serviceId`, `serviceScope`, `allowedScopes`)
  for refs whose scope isn't available. Refs without a `serviceScope` are
  treated as global.

Helpers (rarely needed by apps): `getServiceId(ref)`, `getServiceScope(ref)`,
`assertServiceScope(ref, allowedScopes)`, `assertDependencyScopes(ref)`, types
`ServiceRefScope<TRef>`, `UnwrapServiceRef<TRef>`, `ServiceDeps`,
`ResolvedDeps`, `ValidatedServiceDeps`, `DepsServiceFactory`,
`DepsServiceRefOptions`, `ServiceRefOptions`.
