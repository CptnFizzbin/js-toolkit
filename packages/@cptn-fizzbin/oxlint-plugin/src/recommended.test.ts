import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import fizzbin from "./index.ts"
import { detectCodeStyle } from "./profiles.ts"

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..")
const oxlintBin = join(dirname(fileURLToPath(import.meta.resolve("oxlint/package.json"))), "bin", "oxlint")

interface Diagnostic {
  code: string
  filename: string
}

const files: Record<string, string> = {
  "package.json": JSON.stringify({
    name: "fixture",
    type: "module",
    devDependencies: { typescript: "*" },
    imports: { "#/*": "./src/*" },
  }),
  "tsconfig.json": JSON.stringify({
    compilerOptions: { strict: true, module: "nodenext", target: "es2023", noEmit: true },
    include: ["src"],
  }),
  "oxlint.config.ts": [
    `import { defineConfig } from "oxlint"`,
    `import fizzbin from "@cptn-fizzbin/oxlint-plugin"`,
    ``,
    `// The fixture sits inside a package that depends on the ESLint formatter, which turns codeStyle off by default`,
    `export default defineConfig({ extends: [fizzbin.customize({ codeStyle: true })] })`,
  ].join("\n"),
  "src/a.ts": [
    `export const x = 1 as unknown as string`,
    `export function f(a: number) { return a == 1 }`,
    `console.log(__dirname)`,
    `type U = "a" | "b"`,
    `export function g(u: U) { switch (u) { case "a": return 1 } return 2 }`,
    ``,
  ].join("\n"),
  "src/style.ts": [
    `import { join } from "./a.ts"`,
    `import { sep } from "node:path"`,
    `export const q = {a:1};`,
    ``,
  ].join("\n"),
  "src/Bad_Name.ts": `export const q = 1\n`,
  "src/routes/$id.ts": `export const q = 1\n`,
  "src/sub/b.ts": `import { x } from "../a.ts"\n\nexport const y = x\n`,
}

let fixtureDir: string
let codes: string[]
let diagnostics: Diagnostic[]

function lint(): Diagnostic[] {
  try {
    execFileSync(process.execPath, [oxlintBin, "-c", "oxlint.config.ts", "-f", "json", "src"], {
      cwd: fixtureDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
    return []
  } catch (error) {
    // oxlint exits non-zero when it reports errors; the report is on stdout.
    const { stdout } = error as { stdout?: string }
    if (!stdout) throw error
    return (JSON.parse(stdout) as { diagnostics: Diagnostic[] }).diagnostics
  }
}

describe("recommended config (integration)", () => {
  beforeAll(() => {
    // Lives inside the package so `@cptn-fizzbin/oxlint-plugin` resolves by self-reference
    mkdirSync(join(packageDir, ".tmp"), { recursive: true })
    fixtureDir = mkdtempSync(join(packageDir, ".tmp", "fixture-"))
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(fixtureDir, path)), { recursive: true })
      writeFileSync(join(fixtureDir, path), content)
    }

    diagnostics = lint()
    codes = diagnostics.map((diagnostic) => diagnostic.code)
  }, 60_000)

  afterAll(() => {
    rmSync(fixtureDir, { recursive: true, force: true })
  })

  it("applies base rules", () => {
    expect(codes).toContain("eslint(eqeqeq)")
    expect(codes).toContain("eslint(no-console)")
  })

  it("restricts __dirname in ESM", () => {
    expect(codes).toContain("eslint(no-restricted-globals)")
  })

  it("runs the no-as-unknown-as JS plugin rule", () => {
    expect(codes).toContain("@cptn-fizzbin(no-as-unknown-as)")
  })

  it("runs type-aware rules", () => {
    expect(codes).toContain("typescript(switch-exhaustiveness-check)")
  })

  it("enforces path aliases", () => {
    expect(codes).toContain("@dword-design/import-alias(prefer-alias)")
  })

  it("runs @stylistic rules as JS plugin rules", () => {
    expect(codes).toContain("@stylistic(semi)")
    expect(codes).toContain("@stylistic(key-spacing)")
  })

  it("enforces import order", () => {
    expect(codes).toContain("perfectionist(sort-imports)")
  })

  it("enforces camelCase filenames, except for routes", () => {
    const filenameHits = diagnostics.filter((diagnostic) => diagnostic.code === "unicorn(filename-case)")
    expect(filenameHits.map((diagnostic) => diagnostic.filename)).toEqual(["src/Bad_Name.ts"])
  })
})

describe("codeStyle detection", () => {
  const dirs: string[] = []

  afterEach(() => {
    vi.restoreAllMocks()
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  function inProject(pkg: object): void {
    const dir = mkdtempSync(join(tmpdir(), "fizzbin-codestyle-"))
    dirs.push(dir)
    writeFileSync(join(dir, "package.json"), JSON.stringify(pkg))
    vi.spyOn(process, "cwd").mockReturnValue(dir)
  }

  it("is on by default", () => {
    inProject({ devDependencies: {} })
    expect(detectCodeStyle()).toBe(true)
  })

  it("is off when Prettier is a dependency", () => {
    inProject({ devDependencies: { prettier: "^3.0.0" } })
    expect(detectCodeStyle()).toBe(false)
  })

  it("is off when the ESLint formatter is a dependency", () => {
    inProject({ devDependencies: { "@cptn-fizzbin/eslint-plugin": "*" } })
    expect(detectCodeStyle()).toBe(false)
  })

  it("can be disabled or limited to @stylistic", () => {
    inProject({ devDependencies: {} })
    expect(JSON.stringify(fizzbin.customize({ codeStyle: false }))).not.toContain("@stylistic")
    expect(JSON.stringify(fizzbin.customize({ codeStyle: { sortImports: false } }))).not.toContain("perfectionist")
  })
})

describe("configs", () => {
  it("exposes the custom rule on the plugin", () => {
    expect(Object.keys(fizzbin.plugin.rules ?? {})).toEqual(["no-as-unknown-as"])
  })

  it("lets profiles be disabled", () => {
    const config = fizzbin.customize({ typescript: false, react: false, pathAliases: false })
    expect(config.extends?.some((entry) => entry.jsPlugins?.length)).toBe(false)
  })

  it("rejects filename conventions unicorn cannot express", () => {
    expect(() => fizzbin.customize({ filenames: { filenameConventions: { "**/*.ts": "FLAT_CASE" as never } } }))
      .toThrow(/Unsupported filename convention/)
  })

  it("disables type-aware rules on request", () => {
    const config = fizzbin.customize({ typescript: { typeAware: false } })
    const ts = config.extends?.find((entry) => entry.plugins?.includes("typescript"))
    expect(ts?.options).toBeUndefined()
    expect(JSON.stringify(ts)).not.toContain("switch-exhaustiveness-check")
  })
})
