/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { serviceOverrides } from "./serviceOverrides.ts"

const initializeMiddleware = (service: string = "gateway") => serviceOverrides({ service })

describe("serviceOverrides", () => {
  describe("passthrough for non-override values", () => {
    it("returns a string value unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: "hello" }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toEqual("hello")
    })

    it("returns a number value unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: 42 }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(42)
    })

    it("returns a boolean value unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: true }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(true)
    })

    it("returns null unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: null }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBeNull()
    })

    it("returns an array unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const arr = [1, 2, 3]
      const data = { value: arr }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(arr)
    })

    it("returns a plain object with no $-prefixed keys unchanged", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const obj = { host: "localhost", port: 3000 }
      const data = { value: obj }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(obj)
    })

    it("throws when an object has both regular and $-prefixed keys", () => {
      // Arrange
      const middleware = initializeMiddleware()

      // Act & Assert
      expect(
        () => middleware.onFileLoaded({
          value: {
            host: "localhost",
            $gateway: "gw",
          },
        }),
      ).toThrow()
    })
  })

  describe("service override resolution", () => {
    it("resolves to the matching service value", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: { $gateway: "gw-value", $dashboard: "dash-value" } }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe("gw-value")
    })

    it("resolves to undefined when the service key is not present", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: { $dashboard: "dash-only" } }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBeUndefined()
    })

    it("resolves to an object value for the matching service", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = {
        value: {
          $gateway: { host: "gw.internal", port: 3000 },
          $dashboard: { host: "dash.internal", port: 4000 },
        },
      }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toEqual({ host: "gw.internal", port: 3000 })
    })

    it("resolves to a number value for the matching service", () => {
      // Arrange
      const middleware = initializeMiddleware("dashboard")
      const data = { value: { $gateway: 10, $dashboard: 30 } }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(30)
    })

    it("resolves to a boolean value for the matching service", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = { value: { $gateway: true, $dashboard: false } }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBe(true)
    })
  })

  describe("deeply nested overrides", () => {
    it("resolves a service override nested inside a plain object", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = {
        db: {
          host: { $gateway: "gw-host", $dashboard: "dash-host" },
          port: 5432,
        },
      }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.db).toEqual({ host: "gw-host", port: 5432 })
    })

    it("resolves service overrides at multiple levels of nesting", () => {
      // Arrange
      const middleware = initializeMiddleware()
      const data = {
        services: {
          db: {
            host: { $gateway: "gw-db", $dashboard: "dash-db" },
            port: { $gateway: 5432, $dashboard: 6543 },
          },
        },
      }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.services).toEqual({ db: { host: "gw-db", port: 5432 } })
    })

    it("resolves to undefined for a deeply nested override with no matching service", () => {
      // Arrange
      const middleware = initializeMiddleware("test")
      const data = {
        db: {
          host: { $gateway: "gw-host", $dashboard: "dash-host" },
        },
      }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.db.host).toBeUndefined()
    })
  })

  describe("nested key deletion", () => {
    it("returns undefined for a nested split-key object with no matching service", () => {
      // Arrange
      const middleware = initializeMiddleware("test")
      const data = { value: { $production: 1999, $development: 5432 } }

      // Act
      middleware.onFileLoaded(data)

      // Assert
      expect(data.value).toBeUndefined()
    })
  })
})
