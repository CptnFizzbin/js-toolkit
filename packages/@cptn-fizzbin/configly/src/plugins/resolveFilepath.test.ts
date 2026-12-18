/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import path from "node:path"

import type { JsonObject } from "@cptn-fizzbin/json"
import { describe, expect, it } from "vitest"

import type { ConfiglyContext } from "#/configlyContext.ts"
import { loadConfig } from "#/loader.ts"
import { mocks, writeConfigFixture } from "#test-utils/index.ts"

import type { ResolveFilepathOptions } from "./resolveFilepath.ts"
import { resolveFilepath } from "./resolveFilepath.ts"

const CONFIG_DIR = "/config/dir"
const CONFIG_FILE = `${CONFIG_DIR}/config.yaml`

const parseCtx = (): ConfiglyContext => {
  return mocks.context()
}

const fileCtx = (filePath = CONFIG_FILE): ConfiglyContext & { filePath: string } => {
  return { ...parseCtx(), filePath }
}

async function runPipeline<TInput extends JsonObject = JsonObject, TOutput = TInput>(
  config: TInput,
  options?: ResolveFilepathOptions,
): Promise<{ result: TOutput; configDir: string }> {
  const fixturePath = await writeConfigFixture(config, "config-filepath-test-")
  const result = await loadConfig<TOutput>({
    configFiles: [fixturePath],
    middleware: [
      resolveFilepath(options),
    ],
  })
  return { result, configDir: path.dirname(fixturePath) }
}

describe("resolveFilepath middleware", () => {
  describe("passthrough for non-path values", () => {
    it("passes a number through unchanged", async () => {
      const { result } = await runPipeline({ val: 42 })
      expect(result.val).toBe(42)
    })

    it("passes a boolean through unchanged", async () => {
      const { result } = await runPipeline({ val: true })
      expect(result.val).toBe(true)
    })

    it("passes null through unchanged", async () => {
      const { result } = await runPipeline({ val: null })
      expect(result.val).toBeNull()
    })

    it("passes a plain string through unchanged", async () => {
      const { result } = await runPipeline({ val: "hello" })
      expect(result.val).toBe("hello")
    })
  })

  describe("resolveKeys option", () => {
    it("resolves a top-level key to an absolute path", async () => {
      // Arrange
      const config = { logFile: "./app.log" }

      // Act
      const { result, configDir } = await runPipeline(config, { resolveKeys: ["logFile"] })

      // Assert
      expect(result.logFile).toBe(path.resolve(configDir, "./app.log"))
    })

    it("resolves a nested key using dot notation", async () => {
      // Arrange
      const config = { tls: { certPath: "./cert.pem", keyPath: "./key.pem" } }

      // Act
      const { result, configDir } = await runPipeline(config, { resolveKeys: ["tls.certPath"] })

      // Assert
      expect(result.tls.certPath).toBe(path.resolve(configDir, "./cert.pem"))
    })

    it("does not resolve a key not listed in resolveKeys", async () => {
      // Arrange
      const config = { otherPath: "./other.txt" }

      // Act
      const { result } = await runPipeline(config, { resolveKeys: ["logFile"] })

      // Assert
      expect(result.otherPath).toBe("./other.txt")
    })

    it("passes an absolute path for a listed key through unchanged", async () => {
      // Arrange
      const config = { logFile: "/absolute/app.log" }

      // Act
      const { result } = await runPipeline(config, { resolveKeys: ["logFile"] })

      // Assert
      expect(result.logFile).toBe("/absolute/app.log")
    })

    it("accepts a ResolveKey object with a per-key relativeTo override", async () => {
      // Arrange
      const customBase = "/custom/base"
      const config = { logFile: "./app.log" }

      // Act
      const { result } = await runPipeline(config, {
        resolveKeys: [{ key: "logFile", relativeTo: customBase }],
      })

      // Assert
      expect(result.logFile).toBe(path.resolve(customBase, "./app.log"))
    })

    it("throws for a relative path when the per-key requireAbsolutePath is true", () => {
      // Arrange
      const mw = resolveFilepath({
        resolveKeys: [{ key: "logFile", requireAbsolutePath: true }],
      })
      const config = { logFile: "./relative.log" }

      // Act
      mw.onFileLoaded(config, fileCtx())

      // Assert
      expect(() => mw.parseValue(config.logFile, parseCtx())).toThrow()
    })
  })

  describe("autoResolvePrefix option", () => {
    it("strips the prefix and resolves the path relative to the config file", async () => {
      // Arrange
      const config = { logDir: "file:./logs" }

      // Act
      const { result, configDir } = await runPipeline(config, { autoResolvePrefix: ["file:"] })

      // Assert
      expect(result.logDir).toBe(path.resolve(configDir, "./logs"))
    })

    it("does not modify strings that do not start with any configured prefix", async () => {
      // Arrange
      const config = { logDir: "./logs" }

      // Act
      const { result } = await runPipeline(config, { autoResolvePrefix: ["file:"] })

      // Assert
      expect(result.logDir).toBe("./logs")
    })

    it("passes an absolute prefixed path through unchanged", async () => {
      // Arrange
      const config = { logDir: "file:/absolute/logs" }

      // Act
      const { result } = await runPipeline(config, { autoResolvePrefix: ["file:"] })

      // Assert
      expect(result.logDir).toBe("/absolute/logs")
    })

    it("supports multiple configured prefixes", async () => {
      // Arrange
      const config = { a: "file:./a.txt", b: "@file:./b.txt" }

      // Act
      const { result, configDir } = await runPipeline(config, { autoResolvePrefix: ["file:", "@file:"] })

      // Assert
      expect(result.a).toBe(path.resolve(configDir, "./a.txt"))
      expect(result.b).toBe(path.resolve(configDir, "./b.txt"))
    })
  })

  describe("autoResolveKey option", () => {
    it("promotes the sentinel child key to the parent and resolves the path", () => {
      // Arrange
      const mw = resolveFilepath({ autoResolveKey: ["$file"] })
      const config: JsonObject = { logging: { logsDir: { $file: "./logs" } } }

      // Act
      mw.onFileLoaded(config, fileCtx())
      const logsDir = mw.parseValue((config.logging as JsonObject).logsDir, parseCtx())

      // Assert
      expect(logsDir).toBe(path.resolve(CONFIG_DIR, "./logs"))
    })

    it("resolves a top-level sentinel key", async () => {
      // Arrange
      const config = { outputDir: { $file: "./dist" } }

      // Act
      const { result, configDir } = await runPipeline(config, { autoResolveKey: ["$file"] })

      // Assert
      expect(result.outputDir).toBe(path.resolve(configDir, "./dist"))
    })

    it("ignores objects that do not contain the sentinel key", async () => {
      // Arrange
      const original = { level: "info" }
      const config = { logging: original }

      // Act
      await runPipeline(config, { autoResolveKey: ["$file"] })

      // Assert
      expect(config.logging).toBe(original)
    })

    it("resolves a custom sentinel key name", async () => {
      // Arrange
      const config = { outputDir: { $path: "./dist" } }

      // Act
      const { result, configDir } = await runPipeline(config, { autoResolveKey: ["$path"] })

      // Assert
      expect(result.outputDir).toBe(path.resolve(configDir, "./dist"))
    })

    it("passes an absolute path through the sentinel unchanged", async () => {
      // Arrange
      const config = { outputDir: { $file: "/absolute/dist" } }

      // Act
      const { result } = await runPipeline(config, { autoResolveKey: ["$file"] })

      // Assert
      expect(result.outputDir).toBe("/absolute/dist")
    })
  })

  describe("relativeTo option", () => {
    it("resolves relative to the config file by default", async () => {
      // Arrange
      const config = { logFile: "./app.log" }

      // Act
      const { result, configDir } = await runPipeline(config, { resolveKeys: ["logFile"] })

      // Assert
      expect(result.logFile).toBe(path.resolve(configDir, "./app.log"))
    })

    it("resolves relative to a custom base path", async () => {
      // Arrange
      const customBase = "/custom/base"
      const config = { logFile: "./app.log" }

      // Act
      const { result } = await runPipeline(config, {
        resolveKeys: ["logFile"],
        relativeTo: customBase,
      })

      // Assert
      expect(result.logFile).toBe(path.resolve(customBase, "./app.log"))
    })

    it("resolves relative to process.cwd() when `relativeTo` is set to `__working_dir__`", async () => {
      // Arrange
      const config = { logFile: "./app.log" }

      // Act
      const { result } = await runPipeline(config, {
        resolveKeys: ["logFile"],
        relativeTo: "__working_dir__",
      })

      // Assert
      expect(result.logFile).toBe(path.resolve(process.cwd(), "./app.log"))
    })

    it("resolves relative to the config file when `relativeTo` is set to `__config_file__`", async () => {
      // Arrange
      const config = { logFile: "./app.log" }

      // Act
      const { result, configDir } = await runPipeline(config, {
        resolveKeys: ["logFile"],
        relativeTo: "__config_file__",
      })

      // Assert
      expect(result.logFile).toBe(path.resolve(configDir, "./app.log"))
    })
  })

  describe("requireAbsolutePath option", () => {
    it("passes an absolute path through unchanged", async () => {
      // Arrange
      const config = { logFile: "/absolute/app.log" }

      // Act
      const { result } = await runPipeline(config, {
        resolveKeys: ["logFile"],
        requireAbsolutePath: true,
      })

      // Assert
      expect(result.logFile).toBe("/absolute/app.log")
    })

    it("throws when the value is a relative path and requireAbsolutePath is true", () => {
      // Arrange
      const mw = resolveFilepath({ resolveKeys: ["logFile"], requireAbsolutePath: true })
      const config = { logFile: "./relative.log" }

      // Act
      mw.onFileLoaded(config, fileCtx())

      // Assert
      expect(() => mw.parseValue(config.logFile, parseCtx())).toThrow()
    })
  })
})
