import { describe, expect, it } from "vitest"

import { defaultSanitizers } from "#/sanitizers/defaultSanitizers.ts"

import type { Sanitizer } from "./sanitizer.ts"
import { sanitizeValue } from "./sanitizer.ts"

describe("sanitizeValue", () => {
  it("visits every node with its path and continues into returned objects", () => {
    const paths: string[] = []
    const sanitizer: Sanitizer = {
      sanitize: (value, { path: nodePath }) => {
        paths.push(nodePath.join("."))
        return value
      },
    }

    sanitizeValue({ a: [1, { b: 2 }] }, [sanitizer])

    expect(paths).toEqual(["", "a", "a.0", "a.1", "a.1.b"])
  })

  it("supports subValue for embedded data", () => {
    const sanitizer: Sanitizer = {
      sanitize: (value, { path: nodePath, subValue }) => {
        if (nodePath.at(-1) === "body" && typeof value === "string") {
          return JSON.stringify(subValue(JSON.parse(value)))
        }
        return typeof value === "number" ? 0 : value
      },
    }

    expect(sanitizeValue({ body: "{\"n\":5}", n: 7 }, [sanitizer])).toEqual({ body: "{\"n\":0}", n: 0 })
  })

  it("does not mutate the input", () => {
    const input = { password: "x" }
    sanitizeValue(input, defaultSanitizers)
    expect(input.password).toBe("x")
  })
})
