#!/usr/bin/env vite-node

/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execSync } from "node:child_process"
import { access } from "node:fs/promises"
import { resolve } from "node:path"

import { getWorkspacePackages } from "../lib/package-utils.ts"

const isDryRun = process.argv.includes("--dry-run")

const [_runtime, _script, ...args] = process.argv

const targetPackage = args.find(
  (arg) => !arg.startsWith("--"))

if (!targetPackage) {
  console.error("❌ No package name provided. Usage: ci:release <package-name>")
  process.exit(1)
}

function exec(cmd: string, options: { allowInDryRun?: boolean; cwd?: string } = {}): string {
  if (isDryRun && !options.allowInDryRun) {
    console.log(`  [dry-run] $ ${cmd}`)
    return ""
  } else {
    console.log(`  [exec] $ ${cmd}`)
    return execSync(cmd, { cwd: options.cwd, encoding: "utf8" }).trim()
  }
}

function shortName(name: string): string {
  return name.replace(/^@/, "")
}

async function distExists(pkgDir: string): Promise<boolean> {
  try {
    await access(resolve(pkgDir, "dist"))
    return true
  } catch {
    return false
  }
}

/**
 * Returns true if the given package version is already present on the registry.
 * A non-zero exit from `npm view` means the version does not exist.
 */
function isPublished(name: string, version: string, registry: string | undefined): boolean {
  try {
    let cmd = `npm view ${name}@${version} version`
    if (registry) cmd += ` --registry ${registry}`
    exec(cmd, { allowInDryRun: true })
    return true
  } catch {
    return false
  }
}

if (isDryRun) {
  console.log("🔍 Dry-run mode — no packages will be published or tags pushed.\n")
}

console.log("🔄 Fetching remote tags...")
exec("git fetch --tags", { allowInDryRun: true })

const existingTags = new Set(exec("git tag -l", { allowInDryRun: true }).split("\n").filter(Boolean))

let released = 0
let skipped = 0
let failed = 0

for await (const { pkg, pkgDir } of getWorkspacePackages({ publicOnly: true })) {
  const { name, version, publishConfig, files } = pkg

  if (name !== targetPackage) {
    continue
  }

  const tag = `${shortName(name)}@${version}`
  const registry = publishConfig?.registry

  if (existingTags.has(tag)) {
    console.log(`⏭️  Skipping ${tag} — tag already exists`)
    skipped++
    continue
  }

  // Packages that ship a dist/ must have it built before we can publish.
  if (files?.includes("dist") && !(await distExists(pkgDir))) {
    console.log(`⚠️  Skipping ${name}@${version} — dist/ is missing. Run the build first.`)
    skipped++
    continue
  }

  if (isPublished(name, version, registry)) {
    console.log(`⏭️  Skipping ${name}@${version} — already published to the registry`)
    skipped++
    continue
  }

  console.log(`\n📦 Releasing ${name}@${version}...`)

  // Create the tag locally so it can be pushed after a successful publish.
  exec(`git tag ${tag}`)

  try {
    // yarn handles workspace-protocol dependency replacement during publish.
    exec(`yarn workspace ${name} npm publish`, { allowInDryRun: false })

    exec(`git push origin ${tag}`)
    console.log(`✅ Released and tagged ${tag}`)
    released++
  } catch (err) {
    // Roll back the local tag so a re-run can try again.
    try {
      exec(`git tag -d ${tag}`)
    } catch {
      // ignore — tag may not have been created yet
    }
    console.error(
      `❌ Failed to release ${name}@${version}:`,
      err instanceof Error ? err.message : err,
    )
    failed++
  }
}

console.log(
  `\n✅  Done — ${released} package(s) ${isDryRun ? "would be " : ""}released, ${skipped} skipped, ${failed} failed.`,
)
