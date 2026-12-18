/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { glob, readFile } from "node:fs/promises"
import { resolve } from "node:path"

import type { JsonObject } from "@cptn-fizzbin/json"

export const WORKSPACE_ROOT = resolve(import.meta.dirname, "../..")

export interface PackageJson extends JsonObject {
  name: string
  version: string
  private?: boolean
  files?: string[]
  scripts?: Record<string, string>
  publishConfig?: {
    access?: string
    registry?: string
  }
}

/**
 * Reads and parses a package.json file.
 */
export async function readPackageJson(path: string): Promise<PackageJson> {
  return JSON.parse(await readFile(path, "utf8"))
}

/**
 * Yields the parsed package.json and resolved directory path for every
 * package in the workspace. Pass `{ publicOnly: true }` to exclude private packages.
 */
export async function* getWorkspacePackages(options?: { publicOnly?: boolean }): AsyncGenerator<{
  pkg: PackageJson
  pkgDir: string
  pkgFile: string
}> {
  const paths = glob("packages/**/package.json", {
    cwd: WORKSPACE_ROOT,
    exclude: ["**/node_modules/**"],
  })

  for await (const pkgFile of paths) {
    const pkg = await readPackageJson(resolve(WORKSPACE_ROOT, pkgFile))

    if (options?.publicOnly && pkg.private === true) {
      continue
    }

    yield { pkg, pkgDir: resolve(WORKSPACE_ROOT, pkgFile, ".."), pkgFile }
  }
}
