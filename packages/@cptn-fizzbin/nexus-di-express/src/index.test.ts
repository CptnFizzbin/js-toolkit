/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { EventEmitter } from "node:events"

import type { Context } from "@cptn-fizzbin/nexus-di"
import { ContextBuilder } from "@cptn-fizzbin/nexus-di"
import { TestContext } from "@cptn-fizzbin/nexus-di/test-utils"
import type { Request, Response } from "express"
import { describe, expect, expectTypeOf, it, vi } from "vitest"

import type { RequestContextScope } from "./index.ts"
import { nexusDiContext } from "./index.ts"

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NexusDiExpress {
    interface RequestContext {
      scope: "request"
    }
  }
}

const createRes = (): Response => new EventEmitter() as Response

const createTestContext = (): Context<RequestContextScope> => new TestContext()

describe.concurrent("nexusDiContext", () => {
  describe("scopes", () => {
    it("defaults to the 'global' scope when RequestContext is not augmented", () => {
      expectTypeOf<RequestContextScope<{}>>().toEqualTypeOf<"global" | "singleton">()
    })

    it("adds the scopes declared on RequestContext", () => {
      expectTypeOf<RequestContextScope>().toEqualTypeOf<"global" | "singleton" | "request">()
      expectTypeOf<RequestContextScope<{ scope: "request" | "session" }>>()
        .toEqualTypeOf<"global" | "singleton" | "request" | "session">()
      expectTypeOf<Request["ctx"]>().toEqualTypeOf<Context<"global" | "singleton" | "request">>()
    })

    it("requires the provider to return a context with the configured scopes", () => {
      nexusDiContext(() => new ContextBuilder().scope("request").build())

      // @ts-expect-error - a global context does not have the 'request' scope
      nexusDiContext(() => new ContextBuilder().build())
    })
  })

  it("attaches the provider's return value to req.ctx", () => {
    // Arrange
    const ctx = createTestContext()
    const provider = vi.fn(() => ctx)
    const handler = nexusDiContext(provider)
    const req = {} as Request
    const next = vi.fn()

    // Act
    handler(req, createRes(), next)

    // Assert
    expect(req.ctx).toBe(ctx)
  })

  it("calls next() after attaching the context", () => {
    // Arrange
    const provider = vi.fn(createTestContext)
    const handler = nexusDiContext(provider)
    const next = vi.fn()

    // Act
    handler({} as Request, createRes(), next)

    // Assert
    expect(next).toHaveBeenCalledOnce()
  })

  it("calls the provider with the request", () => {
    // Arrange
    const provider = vi.fn(createTestContext)
    const handler = nexusDiContext(provider)
    const req: Partial<Request> = { headers: { "x-request-id": "abc-123" } }
    const next = vi.fn()

    // Act
    handler(req as Request, createRes(), next)

    // Assert
    expect(provider).toHaveBeenCalledWith(req)
  })

  it("calls the provider fresh for every request", () => {
    // Arrange
    const provider = vi.fn(createTestContext)
    const handler = nexusDiContext(provider)
    const next = vi.fn()

    // Act
    handler({} as Request, createRes(), next)
    handler({} as Request, createRes(), next)

    // Assert
    expect(provider).toHaveBeenCalledTimes(2)
  })

  it("propagates an error thrown by the provider instead of calling next()", () => {
    // Arrange
    const provider = vi.fn(() => {
      throw new Error("build failed")
    })
    const handler = nexusDiContext(provider)
    const next = vi.fn()

    // Act & Assert
    expect(() => handler({} as Request, createRes(), next)).toThrowError("build failed")
    expect(next).not.toHaveBeenCalled()
  })

  describe("cleanup", () => {
    it("does not call ctx.cleanup() when skipCleanup is true", () => {
      // Arrange
      const ctx = createTestContext()
      const cleanup = vi.spyOn(ctx, "cleanup")
      const res = createRes()
      nexusDiContext(() => ctx, { skipCleanup: true })({} as Request, res, vi.fn())

      // Act
      res.emit("close")

      // Assert
      expect(cleanup).not.toHaveBeenCalled()
    })

    it("calls ctx.cleanup() once when the response closes", () => {
      // Arrange
      const ctx = createTestContext()
      const cleanup = vi.spyOn(ctx, "cleanup")
      const handler = nexusDiContext(() => ctx)
      const res = createRes()
      handler({} as Request, res, vi.fn())
      expect(cleanup).not.toHaveBeenCalled()

      // Act
      res.emit("close")
      res.emit("close")

      // Assert
      expect(cleanup).toHaveBeenCalledOnce()
    })

    it("reports cleanup failures to console when no getLogger is given", { concurrent: false }, async () => {
      // Arrange
      const error = new Error("cleanup failed")
      const ctx = createTestContext()
      vi.spyOn(ctx, "cleanup").mockRejectedValue(error)
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
      const res = createRes()
      nexusDiContext(() => ctx)({} as Request, res, vi.fn())

      // Act
      res.emit("close")
      await vi.waitFor(() => expect(consoleError).toHaveBeenCalled())

      // Assert
      expect(consoleError).toHaveBeenCalledWith(expect.any(String), error)
      consoleError.mockRestore()
    })

    it("reports cleanup failures to the logger from getLogger(req)", async () => {
      // Arrange
      const error = new Error("cleanup failed")
      const ctx = createTestContext()
      vi.spyOn(ctx, "cleanup").mockRejectedValue(error)
      const logger = { error: vi.fn() }
      const getLogger = vi.fn(() => logger)
      const req = {} as Request
      const res = createRes()
      nexusDiContext(() => ctx, { getLogger })(req, res, vi.fn())

      // Act
      res.emit("close")
      await vi.waitFor(() => expect(logger.error).toHaveBeenCalled())

      // Assert
      expect(getLogger).toHaveBeenCalledWith(req)
      expect(logger.error).toHaveBeenCalledWith(expect.any(String), error)
    })
  })
})
