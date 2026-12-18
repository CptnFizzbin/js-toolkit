/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Context, DefaultScopes } from "@cptn-fizzbin/nexus-di"
import type { Request, RequestHandler } from "express"

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NexusDiExpress {
    /**
     * Configures the {@link Context} attached to `req.ctx`. Augment it to add scopes on top of
     * `"global"`:
     *
     * ```ts
     * declare global {
     *   namespace NexusDiExpress {
     *     interface RequestContext {
     *       scope: "request"
     *     }
     *   }
     * }
     * ```
     * @public
     */
    interface RequestContext {}
  }

  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    export interface Request {
      /**
       * The Nexus DI {@link Context} for this request, built and attached by
       * {@link nexusDiContext}. Its scopes are configured with
       * {@link NexusDiExpress.RequestContext}.
       */
      ctx: Context<RequestContextScope>
    }
  }
}

/**
 * The scopes of the `Context` attached to `req.ctx`: `"global"` and `"singleton"` plus the `scope` declared on
 * `NexusDiExpress.RequestContext`, if any.
 * @public
 */
export type RequestContextScope<TConfig = NexusDiExpress.RequestContext> =
  | DefaultScopes
  | (TConfig extends { scope: infer TScope extends string } ? TScope : never)

/**
 * Builds the `Context` for a request.
 * @public
 */
export type RequestContextProvider = (req: Request) => Context<RequestContextScope>

/**
 * The part of a logger used by {@link nexusDiContext}.
 * @public
 */
export interface RequestContextLogger {
  error(message: string, ...data: unknown[]): void
}

/**
 * Options for {@link nexusDiContext}.
 * @public
 */
export interface NexusDiContextOptions {
  /** Returns the logger used to report errors for `req`, such as a failed `ctx.cleanup()`. */
  getLogger?: (req: Request) => RequestContextLogger

  /** When `true`, `req.ctx.cleanup()` is not called when the response closes. Defaults to `false`. */
  skipCleanup?: boolean
}

/**
 * Express middleware that builds a fresh Nexus DI `Context` for every
 * request via `provider(req)` and attaches it as `req.ctx`.
 *
 * The provider must return a context with the scopes configured on
 * `NexusDiExpress.RequestContext` (see {@link RequestContextScope}).
 *
 * When the response completes (or the connection closes early), `req.ctx.cleanup()` is called
 * once. The response is already finished by then, so cleanup failures cannot affect it and are
 * reported to the logger returned by `options.getLogger(req)`, or `console` when not given.
 *
 * @public
 */
export function nexusDiContext(
  provider: RequestContextProvider,
  options: NexusDiContextOptions = {},
): RequestHandler {
  return (req, res, next) => {
    const ctx = provider(req)
    req.ctx = ctx
    if (!options.skipCleanup) {
      res.once("close", () => {
        ctx.cleanup().catch((error: unknown) => {
          const logger = options.getLogger?.(req) ?? console
          logger.error("Nexus DI request context cleanup failed", error)
        })
      })
    }
    next()
  }
}
