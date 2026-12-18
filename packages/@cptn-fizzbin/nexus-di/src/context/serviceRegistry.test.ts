/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, it } from "vitest"

import { ServiceAlreadyRegisteredError } from "#/errors/serviceAlreadyRegisteredError.ts"
import { createServiceRef } from "#/services/serviceRef.ts"

import { ServiceRegistry } from "./serviceRegistry.ts"

const dbRef = createServiceRef({ id: "reg.db", factory: () => ({ name: "db" }) })
const repoRef = createServiceRef({
  id: "reg.repo",
  deps: { db: dbRef },
  factory: ({ db }) => ({ db }),
})

describe("ServiceRegistry", () => {
  it("rejects duplicate registrations", () => {
    // Arrange
    const registry = new ServiceRegistry()
    registry.register(dbRef)

    // Act / Assert
    expect(() => registry.register(dbRef)).toThrow(ServiceAlreadyRegisteredError)
  })

  it("only registers on get() when dynamic, including declared deps", () => {
    // Arrange
    const fixed = new ServiceRegistry({ dynamic: false })
    const dynamic = new ServiceRegistry()

    // Act / Assert
    expect(fixed.get(repoRef)).toBeUndefined()
    expect(dynamic.get(repoRef)).toBeTypeOf("function")
    expect(dynamic.serviceIds).toEqual(["reg.repo", "reg.db"])
  })

  it("clone() is independent of the original", () => {
    // Arrange
    const registry = new ServiceRegistry()
    const copy = registry.clone("request")

    // Act
    copy.register(dbRef)

    // Assert
    expect(registry.has("reg.db")).toBe(false)
    expect(copy.availableScopes.has("request")).toBe(true)
  })
})
