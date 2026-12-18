/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { describe, expect, expectTypeOf, it } from "vitest"

import type { FactoryServiceRef, ServiceRef } from "#/services/serviceRef.ts"
import { createServiceRef, createSingletonRef } from "#/services/serviceRef.ts"

import { hasDeps, isFactoryRef, isIdentifiedRef, isRefInScope, isSingletonRef } from "./refGuards.ts"

const plainRef = createServiceRef<{ a: number }>("guards.plain")
const factoryRef = createServiceRef({ id: "guards.factory", factory: () => ({ a: 1 }) })
const singleton = createSingletonRef({ id: "guards.singleton", factory: () => ({ a: 1 }) })
const withDeps = createServiceRef({
  id: "guards.deps",
  deps: { s: singleton },
  factory: ({ s }) => ({ s }),
})
const nameOnly: ServiceRef<{ a: number }> = { name: "NameOnly", $__type: "serviceRef" }

describe("ref guards", () => {
  it("isFactoryRef distinguishes refs with a factory", () => {
    expect(isFactoryRef(plainRef)).toBe(false)
    expect(isFactoryRef(factoryRef)).toBe(true)

    const ref: ServiceRef<{ a: number }> = factoryRef
    if (isFactoryRef(ref)) {
      expectTypeOf(ref).toExtend<FactoryServiceRef<{ a: number }>>()
      expect(ref.factory).toBeTypeOf("function")
    }
  })

  it("isIdentifiedRef distinguishes refs with a serviceId", () => {
    expect(isIdentifiedRef(plainRef)).toBe(true)
    expect(isIdentifiedRef(nameOnly)).toBe(false)

    if (isIdentifiedRef(nameOnly)) {
      expectTypeOf(nameOnly.serviceId).toBeString()
    }
  })

  it("hasDeps detects declared deps", () => {
    expect(hasDeps(withDeps)).toBe(true)
    expect(hasDeps(factoryRef)).toBe(false)
  })

  it("isSingletonRef and isRefInScope check the scope, defaulting to global", () => {
    expect(isSingletonRef(singleton)).toBe(true)
    expect(isSingletonRef(plainRef)).toBe(false)
    expect(isRefInScope(nameOnly, "global")).toBe(true)
    expect(isRefInScope(singleton, "global")).toBe(false)
  })
})
