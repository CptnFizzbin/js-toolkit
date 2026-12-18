import { existsSync, readFileSync } from "node:fs"
import { dirname, join, relative, resolve, sep } from "node:path"

import { globSync } from "glob"
import JSON5 from "json5"

interface PackageJsonLike {
  type?: string
  imports?: Record<string, unknown>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

interface TsconfigLike {
  compilerOptions?: {
    paths?: Record<string, string[]>
  }
}

/** @public */
export type ModuleType = "commonjs" | "module"

function findNearestFile(cwd: string, fileNames: string[]): { dir: string; path: string } | undefined {
  let dir = cwd

  for (;;) {
    for (const fileName of fileNames) {
      const path = join(dir, fileName)
      if (existsSync(path)) {
        return { dir, path }
      }
    }

    const parent = dirname(dir)
    if (parent === dir) {
      return undefined
    }
    dir = parent
  }
}

function readNearestPackageJson(cwd: string): { dir: string; pkg: PackageJsonLike } | undefined {
  const found = findNearestFile(cwd, ["package.json"])
  if (!found) {
    return undefined
  }

  try {
    const pkg = JSON.parse(readFileSync(found.path, "utf8")) as PackageJsonLike
    return { dir: found.dir, pkg }
  } catch {
    return undefined
  }
}

function hasDependency(pkg: PackageJsonLike, name: string): boolean {
  return Boolean(
    pkg.dependencies?.[name]
    || pkg.devDependencies?.[name]
    || pkg.peerDependencies?.[name],
  )
}

/**
 * Determines whether the nearest `package.json` (searched upward from `cwd`)
 * declares `"type": "module"`. Falls back to `"commonjs"` when the field is
 * absent, unreadable, or no `package.json` is found, matching Node's own default.
 * @public
 */
export function detectModuleType(cwd: string = process.cwd()): ModuleType {
  const found = readNearestPackageJson(cwd)
  return found?.pkg.type === "module" ? "module" : "commonjs"
}

/**
 * Detects whether the project uses TypeScript: either a `tsconfig.json` sits
 * alongside the nearest `package.json`, or `typescript` is declared as a
 * dependency, dev dependency, or peer dependency.
 * @public
 */
export function detectTypescript(cwd: string = process.cwd()): boolean {
  const found = readNearestPackageJson(cwd)
  if (found && hasDependency(found.pkg, "typescript")) {
    return true
  }

  const dir = found?.dir ?? cwd
  return existsSync(join(dir, "tsconfig.json"))
}

/**
 * Detects whether the project uses React: `react` is declared as a dependency,
 * dev dependency, or peer dependency in the nearest `package.json`.
 * @public
 */
export function detectReact(cwd: string = process.cwd()): boolean {
  const found = readNearestPackageJson(cwd)
  return found ? hasDependency(found.pkg, "react") : false
}

/**
 * Detects whether the project uses Prettier: `prettier` is declared as a
 * dependency, dev dependency, or peer dependency; a `"prettier"` field is set
 * in the nearest `package.json`; or a Prettier config file sits alongside it.
 * @public
 */
export function detectPrettier(cwd: string = process.cwd()): boolean {
  const found = readNearestPackageJson(cwd)
  if (found && (hasDependency(found.pkg, "prettier") || "prettier" in found.pkg)) {
    return true
  }

  const dir = found?.dir ?? cwd
  return globSync([".prettierrc*", "prettier.config.*"], { cwd: dir, dot: true, nodir: true }).length > 0
}

/**
 * Detects whether path aliases are configured for the project, via `#`-prefixed
 * `imports` in the nearest `package.json` or a non-empty `compilerOptions.paths`
 * in the sibling `tsconfig.json`.
 * @public
 */
export function detectPathAliases(cwd: string = process.cwd()): boolean {
  return Object.keys(resolvePathAliases(cwd, { warn: false })).length > 0
}

/**
 * Options for {@link resolvePathAliases}.
 * @internal
 */
export interface ResolvePathAliasesOptions {
  /** Emits a process warning when aliases are defined in both `package.json` and `tsconfig.json`. @defaultValue true */
  warn?: boolean
}

function stripWildcard(value: string): string {
  return value.endsWith("/*") ? value.slice(0, -2) : value
}

function toAliasPath(dir: string, target: string): string {
  const relativePath = relative(dir, resolve(dir, stripWildcard(target))).split(sep).join("/")
  if (relativePath === "") {
    return "."
  }
  return relativePath.startsWith("..") ? relativePath : `./${relativePath}`
}

function pickImportTarget(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value
  }
  if (Array.isArray(value)) {
    return pickImportTarget(value[0])
  }
  if (value && typeof value === "object") {
    const conditions = value as Record<string, unknown>
    return pickImportTarget(conditions["default"] ?? conditions["types"])
  }
  return undefined
}

function readPackageJsonAliases(pkg: PackageJsonLike | undefined, dir: string): Record<string, string> {
  const aliases: Record<string, string> = {}
  for (const [key, value] of Object.entries(pkg?.imports ?? {})) {
    const target = pickImportTarget(value)
    if (key.startsWith("#") && target) {
      aliases[stripWildcard(key)] = toAliasPath(dir, target)
    }
  }
  return aliases
}

function readTsconfigAliases(dir: string): Record<string, string> {
  const tsconfigPath = join(dir, "tsconfig.json")
  if (!existsSync(tsconfigPath)) {
    return {}
  }

  try {
    const tsconfig = JSON5.parse(readFileSync(tsconfigPath, "utf8")) as TsconfigLike
    const aliases: Record<string, string> = {}
    for (const [key, targets] of Object.entries(tsconfig.compilerOptions?.paths ?? {})) {
      const target = targets[0]
      if (target) {
        aliases[stripWildcard(key)] = toAliasPath(dir, target)
      }
    }
    return aliases
  } catch {
    return {}
  }
}

/**
 * Resolves the project's path aliases into a map of alias prefix to project-relative
 * directory (e.g. `{ "#": "./src" }`), as expected by the `prefer-alias` rule. Aliases come from `#`-prefixed
 * `imports` in the nearest `package.json` and from `compilerOptions.paths` in the
 * sibling `tsconfig.json`. When both define aliases, `package.json` wins on
 * conflicts and a warning recommends defining aliases only in `package.json`
 * (the `tsconfig.json` keeps `paths` only for tooling that still needs them).
 * @internal
 */
export function resolvePathAliases(
  cwd: string = process.cwd(),
  { warn = true }: ResolvePathAliasesOptions = {},
): Record<string, string> {
  const found = readNearestPackageJson(cwd)
  const dir = found?.dir ?? cwd

  const packageAliases = readPackageJsonAliases(found?.pkg, dir)
  const tsconfigAliases = readTsconfigAliases(dir)

  if (warn && Object.keys(packageAliases).length > 0 && Object.keys(tsconfigAliases).length > 0) {
    process.emitWarning(
      `Path aliases are defined in both package.json "imports" and tsconfig.json "compilerOptions.paths" in ${dir}. `
      + `Define path aliases in package.json only; package.json takes precedence on conflicts.`,
      { code: "FIZZBIN_PATH_ALIASES" },
    )
  }

  return { ...tsconfigAliases, ...packageAliases }
}
