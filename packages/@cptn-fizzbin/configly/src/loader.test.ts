/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as path from "node:path"

import { describe, expect, it, vi } from "vitest"
import { z } from "zod"

import { mocks, writeConfigFixture } from "#test-utils/index.ts"

import { Configly, loadConfig, loadMergedConfig, readRawConfig } from "./loader.ts"
import type { ConfiglyPluginObject, PluginContext } from "./plugins/index.ts"

describe("loadConfig", () => {
  describe("basic file loading", () => {
    it("returns the contents of a single config file", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ host: "localhost", port: 3000 })
      const options = mocks.loaderOptions({ configFiles: [filePath] })

      // Act
      const result = await loadConfig(options)

      // Assert
      expect(result).toEqual({ host: "localhost", port: 3000 })
    })

    it("deep-merges multiple config files, with later files taking precedence", async () => {
      // Arrange
      const base = await writeConfigFixture({ host: "localhost", port: 3000, db: { name: "mydb" } })
      const override = await writeConfigFixture({ port: 4000, db: { user: "admin" } })
      const options = mocks.loaderOptions({
        configFiles: [base, override],
      })

      // Act
      const result = await loadConfig(options)

      // Assert
      expect(result).toEqual({
        host: "localhost",
        port: 4000,
        db: { name: "mydb", user: "admin" },
      })
    })

    it("throws when no config files are provided", async () => {
      // Arrange & Act & Assert
      const options = mocks.loaderOptions({ configFiles: [] })
      await expect(loadConfig(options)).rejects.toThrow("At least one config file must be provided")
    })
  })

  describe("error handling", () => {
    it("throws when the YAML file does not contain an object (scalar value)", async () => {
      // Arrange
      const filePath = await writeConfigFixture("just a string")

      // Act & Assert
      await expect(loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
      }))).rejects.toThrow(/does not contain a valid YAML object/)
    })

    it("throws when the YAML file does not contain an object (array value)", async () => {
      // Arrange
      const filePath = await writeConfigFixture(["item1", "item2"])

      // Act & Assert
      await expect(loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
      }))).rejects.toThrow(/does not contain a valid YAML object/)
    })

    it("does not throw when an optional config file does not exist", async () => {
      // Arrange & Act & Assert
      await expect(loadConfig(mocks.loaderOptions({
        configFiles: [{ optional: "/tmp/minerva-test-nonexistent/missing.yaml" }],
      }))).resolves.toEqual({})
    })

    it("throws when a required config file does not exist", async () => {
      // Arrange & Act & Assert
      await expect(loadConfig(mocks.loaderOptions({
        configFiles: ["/tmp/minerva-test-nonexistent/missing.yaml"],
      }))).rejects.toThrow(/Required config file not found/)

      await expect(loadConfig(mocks.loaderOptions({
        configFiles: [{ required: "/tmp/minerva-test-nonexistent/missing.yaml" }],
      }))).rejects.toThrow(/Required config file not found/)
    })
  })

  describe("middleware", () => {
    it("invokes multiple middleware in order", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ count: 0 })
      const calls: number[] = []
      const mw1: ConfiglyPluginObject = { onFileLoaded: () => void calls.push(1) }
      const mw2: ConfiglyPluginObject = { onFileLoaded: () => void calls.push(2) }

      // Act
      await loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
        middleware: [mw1, mw2],
      }))

      // Assert
      expect(calls).toEqual([1, 2])
    })

    describe("lifecycle: onFileLoaded", () => {
      it("calls onFileLoaded for each file when multiple files are provided", async () => {
        // Arrange
        const file1 = await writeConfigFixture({ a: 1 })
        const file2 = await writeConfigFixture({ b: 2 })

        const onFileLoaded = vi.fn()
        const logger = mocks.logger()
        const file1Ctx = mocks.context({ filePath: file1, logger })
        const file2Ctx = mocks.context({ filePath: file2, logger })

        // Act
        await loadConfig(mocks.loaderOptions({
          configFiles: [file1, file2],
          plugins: [{ onFileLoaded }],
          logger,
        }))

        // Assert
        expect(onFileLoaded).toHaveBeenCalledTimes(2)
        expect(onFileLoaded).toHaveBeenCalledWith({ a: 1 }, file1Ctx)
        expect(onFileLoaded).toHaveBeenCalledWith({ b: 2 }, file2Ctx)
      })

      it("allows onFileLoaded middleware to mutate the config object", async () => {
        // Arrange
        const filePath = await writeConfigFixture({ key: "original" })
        const onFileLoaded: ConfiglyPluginObject["onFileLoaded"] = (config) => {
          config["key"] = "mutated"
        }

        // Act
        const result = await loadConfig(mocks.loaderOptions({
          configFiles: [filePath],
          middleware: [{ onFileLoaded }],
        }))

        // Assert
        expect(result).toEqual({ key: "mutated" })
      })

      it("awaits async onFileLoaded middleware", async () => {
        // Arrange
        const filePath = await writeConfigFixture({ key: "value" })
        const order: string[] = []
        const onFileLoaded: ConfiglyPluginObject["onFileLoaded"] = async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 5))
          order.push("middleware")
        }

        // Act
        await loadConfig(mocks.loaderOptions({
          configFiles: [filePath],
          middleware: [{ onFileLoaded }],
        }))
        order.push("after")

        // Assert
        expect(order).toEqual(["middleware", "after"])
      })
    })

    describe("lifecycle: afterMerged", () => {
      it("calls afterMerged once with the merged config after all files are loaded", async () => {
        // Arrange
        const file1 = await writeConfigFixture({ a: 1 })
        const file2 = await writeConfigFixture({ b: 2 })
        const afterMerged = vi.fn()
        const ctx = mocks.context()

        // Act
        await loadConfig(mocks.loaderOptions({
          configFiles: [file1, file2],
          middleware: [{ afterMerged }],
          logger: ctx.logger,
        }))

        // Assert
        expect(afterMerged).toHaveBeenCalledOnce()
        expect(afterMerged).toHaveBeenCalledWith({ a: 1, b: 2 }, ctx)
      })

      it("does not call afterMerged when no files are provided (throws before middleware)", async () => {
        // Arrange
        const afterMerged = vi.fn()

        // Act & Assert
        await expect(loadConfig(mocks.loaderOptions({
          configFiles: [],
          middleware: [{ afterMerged }],
        }))).rejects.toThrow("At least one config file must be provided")
        expect(afterMerged).not.toHaveBeenCalled()
      })

      it("awaits async afterMerged middleware", async () => {
        // Arrange
        const filePath = await writeConfigFixture({ key: "value" })
        const order: string[] = []
        const afterMerged: ConfiglyPluginObject["afterMerged"] = async () => {
          await new Promise<void>((resolve) => setTimeout(resolve, 5))
          order.push("afterMerged")
        }

        // Act
        await loadConfig(mocks.loaderOptions({
          configFiles: [filePath],
          middleware: [{ afterMerged }],
        }))
        order.push("after")

        // Assert
        expect(order).toEqual(["afterMerged", "after"])
      })
    })
  })

  describe("schema", () => {
    it("handles zod prefaults successfully", async () => {
      // Arrange — without .prefault({}), the absent `db` key would bypass the inner defaults
      const filePath = await writeConfigFixture({
        host: "localhost",
        db: {
          name: "database",
        },
      })

      const schema = z.object({
        host: z.string(),
        db: z.object({
          name: z.string(),
          port: z.number().default(5432),
          pool: z.object({
            min: z.number().default(5),
            max: z.number().default(10),
          }).prefault({}),
        }),
      })

      // Act
      const result = await loadConfig(mocks.loaderOptions({ configFiles: [filePath], schema }))

      // Assert
      expect(result).toEqual({
        host: "localhost",
        db: {
          name: "database",
          port: 5432,
          pool: {
            min: 5,
            max: 10,
          },
        },
      })
    })
  })

  describe("lifecycle: parseValue", () => {
    it("handles synchronous parseValue middleware", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ key: "original" })
      const parseValue: ConfiglyPluginObject["parseValue"] = (value) => {
        return value === "original" ? "transformed" : value
      }

      // Act
      const result = await loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
        middleware: [{ parseValue }],
      }))

      // Assert
      expect(result).toEqual({ key: "transformed" })
    })

    it("handles async parseValue middleware", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ key: "value" })
      const order: string[] = []
      const parseValue: ConfiglyPluginObject["parseValue"] = async (value) => {
        if (value !== "value") return value
        await new Promise<void>((resolve) => setTimeout(resolve, 5))
        order.push("middleware")
      }

      // Act
      await loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
        middleware: [{ parseValue }],
      }))
      order.push("after")

      // Assert
      expect(order).toEqual(["middleware", "after"])
    })

    it("drills into an object returned by parseValue", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ wrapper: "replace-me" })
      const parseValue: ConfiglyPluginObject["parseValue"] = (value) => {
        if (value === "replace-me") return { inner: "transform-me" }
        if (value === "transform-me") return "done"
        return value
      }

      // Act
      const result = await loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
        middleware: [{ parseValue }],
      }))

      // Assert
      expect(result).toEqual({ wrapper: { inner: "done" } })
    })
  })

  describe("readRawConfig", () => {
    it("merges raw files in order, skipping missing optional ones", async () => {
      // Arrange
      const a = await writeConfigFixture({ x: "${NOT_RESOLVED}", nested: { a: 1, b: 1 } })
      const b = await writeConfigFixture({ nested: { b: 2 } })

      // Act
      const result = await readRawConfig([a, { optional: b }, { optional: "/nonexistent/c.yaml" }])

      // Assert
      expect(result).toEqual({ x: "${NOT_RESOLVED}", nested: { a: 1, b: 2 } })
    })

    it("keeps loadMergedConfig as a deprecated alias", () => {
      expect(loadMergedConfig).toBe(readRawConfig)
      expect(Configly.loadMergedConfig).toBe(readRawConfig)
    })

    it("throws for a missing required file", async () => {
      await expect(readRawConfig([{ path: "/nonexistent/c.yaml", required: true }])).rejects.toThrow("ENOENT")
    })
  })

  describe("logger factory", () => {
    it("calls the factory with the resolved config files before loading", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ a: "x" })
      const logger = mocks.logger()
      const factory = vi.fn().mockResolvedValue(logger)

      // Act
      await loadConfig(mocks.loaderOptions({ configFiles: [{ optional: filePath }], logger: factory }))

      // Assert
      expect(factory).toHaveBeenCalledExactlyOnceWith({ configFiles: [{ path: path.resolve(filePath), required: false }] })
    })
  })

  describe("plugins", () => {
    it("accepts plugin objects and factories in `plugins`, in order", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ a: "x" })
      const logger = { info: vi.fn(), debug: vi.fn(), warn: vi.fn(), error: vi.fn() }
      const contexts: PluginContext[] = []
      const factory = (ctx: PluginContext): ConfiglyPluginObject => {
        contexts.push(ctx)
        return { parseValue: (v) => (v === "x" ? "y" : v) }
      }
      const object: ConfiglyPluginObject = { parseValue: (v) => (v === "y" ? "z" : v) }

      // Act
      const result = await loadConfig(
        mocks.loaderOptions({ configFiles: [filePath], logger, plugins: [factory, object] }),
      )

      // Assert
      expect(result).toEqual({ a: "z" })
      expect(contexts).toHaveLength(1)
      expect(contexts[0]!.configly.loadConfig).toBe(loadConfig)
      expect(contexts[0]!.logger).toBe(logger)
    })

    it("still accepts the deprecated `middleware` option, after `plugins`", async () => {
      // Arrange
      const filePath = await writeConfigFixture({ a: "x" })
      let calls = 0
      const factory = (_ctx: PluginContext): ConfiglyPluginObject => {
        calls++
        return { parseValue: (v) => (v === "y" ? "z" : v) }
      }

      // Act
      const result = await loadConfig(mocks.loaderOptions({
        configFiles: [filePath],
        plugins: [{ parseValue: (v) => (v === "x" ? "y" : v) }],
        middleware: [factory],
      }))

      // Assert
      expect(result).toEqual({ a: "z" })
      expect(calls).toBe(1)
    })

    it("exposes the built-in plugins as Configly.plugins and the deprecated Configly.middleware", () => {
      expect(Configly.middleware).toBe(Configly.plugins)
    })
  })
})
