import { writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import type { PackageJson } from "../lib/package-utils.ts"
import { getWorkspacePackages, WORKSPACE_ROOT } from "../lib/package-utils.ts"

interface WorkspacePackageEntry {
  pkg: PackageJson
  pkgDir: string
  pkgFile: string
}

const isFix = process.argv.includes("--fix")

/**
 * Canonical default values for scripts that every package must define.
 * The `build` default is an explicit no-op so packages that don't compile
 * still satisfy CI without silently skipping the step.
 */
const REQUIRED_SCRIPTS: Record<string, string> = {
  "prepack": "yarn build",
  "fix": "npm-run-all -lsn '*:fix'",
  "lint": "npm-run-all -lsn '*:lint'",
  "build": "yarn clean && yarn tsdown",
  "build:api-report": "yarn api-report",
  "tsc": "tsc -b",
  "tsc:fix": "yarn tsc",
  "tsc:lint": "yarn tsc",
  "test": "vitest",
  "test:watch": "yarn test --watch",
  "test:ui": "yarn test --ui",
  "api-report": "yarn build && api-extractor run",
  "api-report:check": "api-extractor run",
  "api-report:fix": "yarn build:api-report",
  "clean": "rimraf dist",
  "changeset": "yarn root:changeset",
}

/** Linting scripts for packages that lint with ESLint alone. */
const ESLINT_SCRIPTS: Record<string, string> = {
  "eslint": "eslint .",
  "eslint:fix": "yarn eslint --fix",
  "eslint:lint": "yarn eslint",
}

/**
 * Linting scripts for packages that lint with Oxlint, using ESLint purely as
 * a formatter (the `oxlint` hybrid setup of `@cptn-fizzbin/eslint-plugin`).
 */
const OXLINT_SCRIPTS: Record<string, string> = {
  "format": "eslint .",
  "format:fix": "yarn format --fix",
  "format:lint": "yarn format",
  "code:fix": "oxlint --fix",
  "code:lint": "oxlint",
}

/** A package uses the Oxlint hybrid when it declares `oxlint` or already has a `code:lint` script. */
function usesOxlint(pkg: PackageJson): boolean {
  const devDependencies = pkg.devDependencies as Record<string, string> | undefined
  return Boolean(devDependencies?.["oxlint"] || pkg.scripts?.["code:lint"])
}

const DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "peerDependencies"] as const

const CHECKS_PERFORMED = [
  `Required scripts present`,
  "Public packages have a publishConfig with access=\"public\"",
  "Public packages don't depend on private @cptn-fizzbin/* packages",
]

const allPackages: WorkspacePackageEntry[] = []
for await (const entry of getWorkspacePackages()) {
  allPackages.push(entry)
}

const byName = new Map(allPackages.map((entry) => [entry.pkg.name, entry]))

// Fixes can touch a package other than the one currently being checked
// (e.g. marking a dependency public), so writes are deferred and deduped here.
const dirtyEntries = new Set<WorkspacePackageEntry>()

/**
 * Returns workspace-package entries that `pkg` depends on (across
 * dependencies/devDependencies/peerDependencies) but which are still private.
 */
function getPrivateWorkspaceDeps(pkg: PackageJson): WorkspacePackageEntry[] {
  const result: WorkspacePackageEntry[] = []

  for (const field of DEPENDENCY_FIELDS) {
    const deps = pkg[field] as Record<string, string> | undefined
    if (!deps) continue

    for (const depName of Object.keys(deps)) {
      if (!depName.startsWith("@cptn-fizzbin/")) continue

      const depEntry = byName.get(depName)
      if (depEntry && depEntry.pkg.private === true) result.push(depEntry)
    }
  }

  return result
}

/**
 * Resolves "public package depends on private package" violations by flipping
 * the dependency public. Runs to a fixed point since doing so can transitively
 * expose more private dependencies further down the graph.
 */
function fixPrivateDependenciesOfPublicPackages(): number {
  let fixedCount = 0
  let changed = true

  while (changed) {
    changed = false

    for (const { pkg } of allPackages) {
      if (pkg.private === true) continue

      for (const depEntry of getPrivateWorkspaceDeps(pkg)) {
        console.log(`\n📦 ${depEntry.pkg.name} (${depEntry.pkgFile})`)
        console.log(`  ✅ Fixed: private is now false — required by public package "${pkg.name}"`)

        depEntry.pkg.private = false
        dirtyEntries.add(depEntry)
        fixedCount++
        changed = true
      }
    }
  }

  return fixedCount
}

let totalIssues = 0
let totalFixed = isFix ? fixPrivateDependenciesOfPublicPackages() : 0

for (const entry of allPackages) {
  const { pkg, pkgFile } = entry
  const issues: string[] = []
  const fixes: Array<() => void> = []

  const scripts = pkg.scripts ?? {}
  const isPublic = pkg.private !== true

  const requiredScripts = { ...REQUIRED_SCRIPTS, ...(usesOxlint(pkg) ? OXLINT_SCRIPTS : ESLINT_SCRIPTS) }
  for (const [name, defaultValue] of Object.entries(requiredScripts)) {
    const hasScript = name in scripts
    if (!hasScript) {
      issues.push(`Missing script: "${name}"`)
      fixes.push(() => {
        if (!pkg.scripts) pkg.scripts = {}
        ;
        (pkg.scripts as Record<string, string>)[name] = defaultValue
      })
    }
  }

  if (isPublic) {
    const publishConfig = pkg.publishConfig

    if (!publishConfig) {
      issues.push(`Missing publishConfig`)
      fixes.push(() => {
        pkg.publishConfig = { access: "public" }
      })
    } else {
      if (publishConfig["access"] !== "public") {
        issues.push(`publishConfig.access should be "public" (found ${JSON.stringify(publishConfig["access"])})`)
        fixes.push(() => {
          publishConfig["access"] = "public"
        })
      }
    }

    for (const depEntry of getPrivateWorkspaceDeps(pkg)) {
      issues.push(`Depends on "${depEntry.pkg.name}", which is private`)
      fixes.push(() => {
        depEntry.pkg.private = false
        dirtyEntries.add(depEntry)
      })
    }
  }

  if (issues.length === 0) continue

  console.log(`\n📦 ${pkg.name} (${pkgFile})`)

  for (const issue of issues) {
    console.log(`  ${isFix ? "✅ Fixed" : "❌"}: ${issue}`)
  }

  if (isFix) {
    for (const fix of fixes) fix()
    dirtyEntries.add(entry)
    totalFixed += issues.length
  } else {
    totalIssues += issues.length
  }
}

if (isFix) {
  for (const { pkg, pkgFile } of dirtyEntries) {
    await writeFile(resolve(WORKSPACE_ROOT, pkgFile), JSON.stringify(pkg, null, 2) + "\n", "utf8")
  }
}

if (isFix) {
  if (totalFixed === 0) {
    console.log("\n✅ Checked:")
    for (const check of CHECKS_PERFORMED) console.log(`  ✅ ${check}`)
  } else {
    console.log(`\n✅ Fixed ${totalFixed} issue(s).`)
  }
} else if (totalIssues === 0) {
  console.log("✅ Checked:")
  for (const check of CHECKS_PERFORMED) console.log(`  ✅ ${check}`)
} else {
  console.log(`\n❌ Found ${totalIssues} issue(s). Run with --fix to automatically resolve them.`)
  process.exit(1)
}
