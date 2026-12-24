import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, describe, expect, it, vi } from "vitest"

import fizzbin from "./index.ts"
import { detectOxlint } from "./profiles.ts"

function ruleNames(configs: readonly { rules?: object }[]): string[] {
  return configs.flatMap((config) => Object.keys(config.rules ?? {}))
}

describe("oxlint hybrid (formatting-only mode)", () => {
  const dirs: string[] = []

  afterEach(() => {
    vi.restoreAllMocks()
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  function project(rootPkg: object, childPkg?: object): string {
    const root = mkdtempSync(join(tmpdir(), "fizzbin-format-"))
    dirs.push(root)
    writeFileSync(join(root, "package.json"), JSON.stringify(rootPkg))

    if (!childPkg) return root

    const child = join(root, "packages", "child")
    mkdirSync(child, { recursive: true })
    writeFileSync(join(child, "package.json"), JSON.stringify(childPkg))
    return child
  }

  it("detects oxlint in the nearest package.json", () => {
    vi.spyOn(process, "cwd").mockReturnValue(project({ devDependencies: { oxlint: "^1.0.0" } }))
    expect(detectOxlint()).toBe(true)
  })

  it("detects oxlint hoisted to a parent package.json", () => {
    vi.spyOn(process, "cwd").mockReturnValue(project({ devDependencies: { oxlint: "^1.0.0" } }, { name: "child" }))
    expect(detectOxlint()).toBe(true)
  })

  it("does not detect oxlint when it is absent", () => {
    vi.spyOn(process, "cwd").mockReturnValue(project({ devDependencies: {} }))
    expect(detectOxlint()).toBe(false)
  })

  it("makes recommended formatting-only when oxlint is detected", () => {
    vi.spyOn(process, "cwd").mockReturnValue(project({ devDependencies: { oxlint: "^1.0.0" } }))

    const rules = ruleNames(fizzbin.configs.recommended)
    expect(rules).toContain("@stylistic/indent")
    expect(rules).toContain("import-x/order")
    expect(rules).not.toContain("no-console")
    expect(rules).not.toContain("eqeqeq")
    expect(rules.some((rule) => rule.startsWith("@typescript-eslint/"))).toBe(false)
    expect(rules).not.toContain("check-file/filename-naming-convention")
  })

  it("can be forced on or off", () => {
    vi.spyOn(process, "cwd").mockReturnValue(project({ devDependencies: {} }))

    expect(ruleNames(fizzbin.customize({ oxlint: true }))).not.toContain("no-console")
    expect(ruleNames(fizzbin.customize({ oxlint: false }))).toContain("no-console")
  })

  it("exposes the formatting config directly", () => {
    const rules = ruleNames(fizzbin.configs.format)
    expect(rules).toContain("@stylistic/indent")
    expect(rules).not.toContain("no-console")
  })
})
