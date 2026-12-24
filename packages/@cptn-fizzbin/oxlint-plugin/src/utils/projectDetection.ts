import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"

export interface PackageJsonLike {
  type?: string
  imports?: Record<string, unknown>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

export interface TsconfigLike {
  compilerOptions?: {
    paths?: Record<string, string[]>
  }
}

/** @public */
export type ModuleType = "commonjs" | "module"

export function findNearestFile(cwd: string, fileNames: string[]): { dir: string; path: string } | undefined {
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

export function readNearestPackageJson(cwd: string): { dir: string; pkg: PackageJsonLike } | undefined {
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

/**
 * Whether `name` is declared as a dependency in the nearest `package.json` or
 * any `package.json` above it, so a dependency hoisted to a workspace root
 * counts for every package below it.
 */
export function hasDependencyInAncestors(cwd: string, name: string): boolean {
  let dir = cwd

  for (;;) {
    const found = findNearestFile(dir, ["package.json"])
    if (!found) {
      return false
    }

    const pkg = readNearestPackageJson(found.dir)?.pkg
    if (pkg && hasDependency(pkg, name)) {
      return true
    }

    const parent = dirname(found.dir)
    if (parent === found.dir) {
      return false
    }
    dir = parent
  }
}

export function hasDependency(pkg: PackageJsonLike, name: string): boolean {
  return Boolean(
    pkg.dependencies?.[name]
    || pkg.devDependencies?.[name]
    || pkg.peerDependencies?.[name],
  )
}

/**
 * Detects whether the project uses Prettier: `prettier` is declared as a
 * dependency, dev dependency, or peer dependency; a `"prettier"` field is set
 * in the nearest `package.json`; or a Prettier config file sits alongside it.
 */
export function detectPrettier(cwd: string = process.cwd()): boolean {
  const found = readNearestPackageJson(cwd)
  if (found && (hasDependency(found.pkg, "prettier") || "prettier" in found.pkg)) {
    return true
  }

  const dir = found?.dir ?? cwd
  return readdirSync(dir).some((file) => /^(\.prettierrc|prettier\.config\.)/.test(file))
}
