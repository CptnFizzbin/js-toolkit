/**
 * Selects the public packages with an unreleased version, stages each on npm, creates its git tag
 * and GitHub release, then prints a table of results.
 *
 * A package version is skipped when it is already on the registry, or already has a GitHub
 * release (staged and awaiting approval). If you reject a staged package, delete its release and
 * tag, then re-run to stage it again.
 *
 * Nothing needs building first: publishing runs each selected package's `prepack` script.
 * Needs `YARN_NPM_AUTH_TOKEN` and `GH_TOKEN`. `--dry-run` changes nothing.
 */
import { spawnSync } from "node:child_process"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"

import { getWorkspacePackages } from "../lib/package-utils.ts"
import type { PackageJson } from "../lib/package-utils.ts"

const REGISTRY = "https://registry.npmjs.org"

const isDryRun = process.argv.includes("--dry-run")

function run(command: string, args: string[], input?: string): { ok: boolean; output: string } {
  const { status, stdout, stderr, error } = spawnSync(command, args, { encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 })
  if (error) throw error
  return { ok: status === 0, output: `${stdout}${stderr}`.trim() }
}

async function isPublished({ name, version }: PackageJson): Promise<boolean> {
  const response = await fetch(`${REGISTRY}/${name.replaceAll("/", "%2F")}`)
  if (response.status === 404) return false
  if (!response.ok) throw new Error(`Registry lookup for ${name} failed: HTTP ${response.status}`)

  const { versions = {} } = await response.json() as { versions?: Record<string, unknown> }
  return version in versions
}

/** The body of this version's `## <version>` section in the package's CHANGELOG.md. */
async function releaseNotes(pkgDir: string, version: string): Promise<string> {
  const changelog = await readFile(resolve(pkgDir, "CHANGELOG.md"), "utf8").catch(() => "")
  const section = changelog.split(/^## /m).find((part) => part.startsWith(`${version}\n`))
  return section?.slice(version.length).trim() ?? ""
}

function stage({ name, version }: PackageJson): void {
  // A prerelease such as 1.0.0-beta.1 goes to the "beta" dist-tag, never to "latest".
  const distTag = version.split("-")[1]?.split(".")[0] ?? "latest"
  const publish = ["npm", "publish", "--staged", "--access", "public", "--tag", distTag]
  const { ok, output } = run("yarn", ["workspace", name, ...publish])
  console.log(output)

  // A 409 means an earlier run staged this version but did not get as far as the release.
  if (!ok && !output.includes("Response Code: 409")) throw new Error(`Failed to stage ${name}@${version}`)
}

async function createRelease({ name, version }: PackageJson, pkgDir: string): Promise<void> {
  const tag = `${name}@${version}`
  const args = ["release", "create", tag, "--title", tag, "--notes-file", "-"]
  if (process.env.GITHUB_SHA) args.push("--target", process.env.GITHUB_SHA)
  if (version.includes("-")) args.push("--prerelease")

  const { ok, output } = run("gh", args, await releaseNotes(pkgDir, version))
  if (!ok) throw new Error(`Staged ${tag}, but creating its release failed: ${output}`)
  console.log(output)
}

if (!isDryRun && !process.env.YARN_NPM_AUTH_TOKEN) {
  console.error("❌ YARN_NPM_AUTH_TOKEN is empty. Is the NPM_AUTH_TOKEN secret available to this job?")
  process.exit(1)
}

const results: { package: string; version: string; result: string }[] = []
const selected: { pkg: PackageJson; pkgDir: string }[] = []

function record({ name, version }: PackageJson, result: string): void {
  results.push({ package: name, version, result })
}

function fail(pkg: PackageJson, err: unknown): void {
  console.error(`❌ ${err instanceof Error ? err.message : String(err)}`)
  record(pkg, "❌ failed")
  process.exitCode = 1
}

for await (const { pkg, pkgDir } of getWorkspacePackages({ publicOnly: true })) {
  try {
    if (await isPublished(pkg)) record(pkg, "⏭️ already published")
    else if (run("gh", ["release", "view", `${pkg.name}@${pkg.version}`]).ok) record(pkg, "⏭️ already staged")
    else selected.push({ pkg, pkgDir })
  } catch (err) {
    fail(pkg, err)
  }
}

for (const { pkg, pkgDir } of selected) {
  if (isDryRun) {
    record(pkg, "📦 would be staged")
    continue
  }

  console.log(`📦 Staging ${pkg.name}@${pkg.version}`)
  try {
    stage(pkg)
    await createRelease(pkg, pkgDir)
    record(pkg, "✅ staged")
  } catch (err) {
    fail(pkg, err)
  }
}

console.table(results.toSorted((a, b) => a.package.localeCompare(b.package)))
