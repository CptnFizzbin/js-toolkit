import { existsSync, readFileSync } from "node:fs"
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

export function hasDependency(pkg: PackageJsonLike, name: string): boolean {
  return Boolean(
    pkg.dependencies?.[name]
    || pkg.devDependencies?.[name]
    || pkg.peerDependencies?.[name],
  )
}
