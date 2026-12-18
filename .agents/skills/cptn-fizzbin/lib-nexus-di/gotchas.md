# Gotchas

- Don't inject or store the `Context` inside a service — declare `deps` and
  pass them to the constructor so the class is testable without a container.
- Don't share one `ContextBuilder` across requests and `add()` to it per
  request — the 2nd request throws `ServiceAlreadyRegisteredError`. Create a
  builder inside the provider, or derive one with `base.scope(...)` /
  `base.clone()`.
- Services are cached per `Context`, so a new context per request means new
  instances per request. Exception: `"singleton"`-scope refs
  (`createSingletonRef`) cache their instance in the ref, so it is shared per
  process by every context.
- `deps` are only validated for refs registered with their bundled factory.
- Removed in 0.3.0 (don't use): `@Service` decorator, `ServiceProvider`,
  `ContextBuilder.use()`, `new ContextBuilder(logger)` (now `{ logger }`),
  `new Context(services)`.
