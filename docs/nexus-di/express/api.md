---
order: 4
breadcrumbs: true
---

# API overview

Part of [`@cptn-fizzbin/nexus-di-express`](index.md).

| Export                   | Purpose                                                                         |
|--------------------------|---------------------------------------------------------------------------------|
| `nexusDiContext`         | `(provider, options?) => RequestHandler`; builds a context per request, sets `req.ctx` and calls `ctx.cleanup()` when the response closes. |
| `NexusDiContextOptions`  | `{ getLogger?, skipCleanup? }` — `getLogger(req)` supplies the logger for cleanup failures (defaults to `console`); `skipCleanup: true` disables the per-request `ctx.cleanup()` on response close (the context is still cleaned up on process exit). |
| `RequestContextProvider` | `(req: Request) => Context<RequestContextScope>` — the provider type.           |
| `RequestContextScope`    | `"global"` plus the `scope` declared on `NexusDiExpress.RequestContext`.        |
| `NexusDiExpress.RequestContext` | Global interface to augment with `scope` to configure `req.ctx`.         |
| `Express.Request.ctx`    | Global augmentation: `ctx: Context<RequestContextScope>`.                       |
