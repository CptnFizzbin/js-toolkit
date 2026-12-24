// Plans a CI run. Emits (to stdout as JSON, and to $GITHUB_OUTPUT when set):
//
//   matrix   test matrix ({ include: [...] }) for the packages that need testing
//   changed  names of packages to build, lint and pack
//   build    names of packages to build (changed packages plus their workspace dependencies)
//   lintMatrix  lint matrix ({ include: [...] }), one entry per changed package, each with the
//            `yarn workspaces foreach` flags to build that package and its workspace dependencies
//   hasChanged / hasTests   "true" when `changed` / `matrix` are non-empty
//
// With BASE_SHA set (pull requests), only packages touched by the diff against it are planned:
// the packages with changed files, plus every package that depends on one (transitively).
// A change outside `packages/` that is not clearly irrelevant (lockfile, root config, CI, ...)
// plans every package. Without BASE_SHA (pushes to main) every package is planned.
//
// Test matrix:
// - Every public package with real tests runs on each Node version below.
// - Packages with a `react` peer dependency also run against the latest React major and the
//   previous two (on the primary Node version only), skipping majors the peer range disallows.
import { execFileSync } from "node:child_process"
import { appendFileSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

// Last three LTS lines (Node 26 "Lithium", 24 "Krypton", 22 "Jod") plus the newest release.
const NODE_VERSIONS = ["22", "24", "26", "latest"]
const PRIMARY_NODE = "24"
const REACT_MAJORS = [19, 18, 17]

// Changes outside packages/ that cannot affect any package.
const IRRELEVANT = [/^docs\//, /^\.changeset\//, /^\.run\//, /^\.agents\//, /^[^/]+\.md$/, /^LICENSE$/]

const root = new URL("../../packages", import.meta.url).pathname

/** Minimal check of a peer range (`^N`, `>=N`, `N.x`, joined by `||`) against a React major. */
function allowsMajor(range, major) {
  return range.split("||").some((part) => {
    const m = part.trim().match(/^(\^|~|>=|>)?\s*v?(\d+)/)
    if (!m) return false
    const n = Number(m[2])
    if (m[1] === ">=") return major >= n
    if (m[1] === ">") return major > n
    return major === n
  })
}

// ---- Load workspace packages -------------------------------------------------------------

const packages = new Map() // name -> { name, dir, pkg, deps: Set<name> }
for (const scope of readdirSync(root)) {
  for (const dir of readdirSync(join(root, scope))) {
    try {
      const pkg = JSON.parse(readFileSync(join(root, scope, dir, "package.json"), "utf8"))
      packages.set(pkg.name, { name: pkg.name, dir: `packages/${scope}/${dir}/`, pkg, deps: new Set() })
    } catch {
      // not a package
    }
  }
}
for (const p of packages.values()) {
  const all = { ...p.pkg.dependencies, ...p.pkg.devDependencies, ...p.pkg.peerDependencies }
  for (const [name, range] of Object.entries(all)) {
    if (packages.has(name) && String(range).startsWith("workspace:")) p.deps.add(name)
  }
}

// ---- Work out which packages are affected ------------------------------------------------

let affected = new Set(packages.keys())
const baseSha = process.env.BASE_SHA
if (baseSha) {
  const files = execFileSync("git", ["diff", "--name-only", baseSha, process.env.HEAD_SHA ?? "HEAD"], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)

  const direct = new Set()
  let everything = false
  for (const file of files) {
    const owner = [...packages.values()].find((p) => file.startsWith(p.dir))
    if (owner) direct.add(owner.name)
    else if (!IRRELEVANT.some((re) => re.test(file))) everything = true
  }

  if (!everything) {
    affected = new Set(direct)
    // Add dependents until stable.
    // A Set visits members added during iteration, so this reaches transitive dependents.
    for (const name of affected) {
      for (const p of [...packages.values()].filter((other) => other.deps.has(name))) affected.add(p.name)
    }
  }
  console.error(`changed files: ${files.length}; ${everything ? "global change" : "packages: " + ([...affected].join(", ") || "none")}`)
}

// Build the affected packages and everything they depend on.
const build = new Set(affected)
for (const name of build) for (const dep of packages.get(name).deps) build.add(dep)

// ---- Test matrix -------------------------------------------------------------------------

const include = []
for (const name of [...affected].sort((a, b) => a.localeCompare(b))) {
  const { pkg } = packages.get(name)
  if (pkg.private || !pkg.scripts?.test || pkg.scripts.test.startsWith("echo")) continue

  for (const node of NODE_VERSIONS) {
    include.push({ package: name, node, react: "", label: `${name} · node ${node}` })
  }

  if (pkg.peerDependencies?.react) {
    for (const major of REACT_MAJORS) {
      if (!allowsMajor(pkg.peerDependencies.react, major)) continue
      include.push({
        package: name,
        node: PRIMARY_NODE,
        react: `^${major}`,
        label: `${name} · node ${PRIMARY_NODE} · react ${major}`,
      })
    }
  }
}

// ---- Lint matrix -------------------------------------------------------------------------

// A package is linted on its own job, so it only builds itself and its own dependencies
// (lint steps such as api-report checks need dist output).
function dependencyClosure(name) {
  const closure = new Set([name])
  for (const member of closure) for (const dep of packages.get(member).deps) closure.add(dep)
  return [...closure].sort((a, b) => a.localeCompare(b))
}

const lintInclude = [...affected].sort((a, b) => a.localeCompare(b)).map((name) => ({
  package: name,
  public: !packages.get(name).pkg.private,
  buildFlags: dependencyClosure(name).map((member) => `--include ${member}`).join(" "),
}))

const outputs = {
  lintMatrix: JSON.stringify({ include: lintInclude }),
  matrix: JSON.stringify({ include }),
  changed: JSON.stringify([...affected].sort((a, b) => a.localeCompare(b))),
  build: JSON.stringify([...build].sort((a, b) => a.localeCompare(b))),
  hasChanged: String(affected.size > 0),
  hasTests: String(include.length > 0),
}
console.log(JSON.stringify(outputs, null, 2))
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => `${k}=${v}\n`).join(""))
}
