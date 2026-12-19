import { existsSync, readFileSync } from "node:fs"
import { join, relative, resolve, sep } from "node:path"

import JSON5 from "json5"

import type { PackageJsonLike, TsconfigLike } from "../utils/projectDetection.ts"
import { readNearestPackageJson } from "../utils/projectDetection.ts"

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
 * Options for {@link resolvePathAliases}.
 * @internal
 */
export interface ResolvePathAliasesOptions {
  /** Emits a process warning when aliases are defined in both `package.json` and `tsconfig.json`. @defaultValue true */
  warn?: boolean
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
  { warn = true }: ResolvePathAliasesOptions = {},
): Record<string, string> {
  const cwd = process.cwd()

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
