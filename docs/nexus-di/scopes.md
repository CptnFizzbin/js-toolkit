---
order: 3
---

# Scopes

Part of [`@cptn-fizzbin/nexus-di`](index.md).

```ts
const ctx = new ContextBuilder() // ContextBuilder<"global">
  .scope("request") // same builder, retyped: ContextBuilder<"global" | "request">
  .add(dbRef)
  .add(requestInfoRef, { id: "abc" })
  .build() // Context<"global" | "request">
```

- `.scope(...scopes)` modifies the builder in place and returns it; `.clone()` first to keep the original unchanged.
- A factory for a ref in scope `S` receives a `ScopedContext<S>`
  (`Context<S | "global">`).
- A ref's `deps` may only be in its own scope or `"global"`. This is a compile
  error, and `ContextBuilder.add()` throws `DependencyScopeError` for callers
  that bypass the type system.
- `ContextBuilder.add()` and `Context.resolve()` throw `ServiceScopeError` for
  refs whose scope is not available.
