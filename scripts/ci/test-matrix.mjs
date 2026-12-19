#!/usr/bin/env node
// Emits the GitHub Actions test matrix as JSON on stdout (and to $GITHUB_OUTPUT).
//
// - Every public package is tested on each Node version below.
// - Packages with a `react` peer dependency are additionally tested against the latest
//   React major and the previous two (on the primary Node version only, to bound job
//   count), skipping majors the package's peer range does not allow.
import { appendFileSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

// Last three LTS lines (Node 26 "Lithium", 24 "Krypton", 22 "Jod") plus the newest release.
const NODE_VERSIONS = ["22", "24", "26", "latest"]
const PRIMARY_NODE = "24"
const REACT_MAJORS = [19, 18, 17]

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

const root = new URL("../../packages", import.meta.url).pathname
const include = []

for (const scope of readdirSync(root)) {
  for (const dir of readdirSync(join(root, scope))) {
    let pkg
    try {
      pkg = JSON.parse(readFileSync(join(root, scope, dir, "package.json"), "utf8"))
    } catch {
      continue
    }
    if (pkg.private || !pkg.scripts?.test || pkg.scripts.test.startsWith("echo")) continue

    for (const node of NODE_VERSIONS) {
      include.push({ package: pkg.name, node, react: "", label: `${pkg.name} · node ${node}` })
    }

    if (pkg.peerDependencies?.react) {
      for (const major of REACT_MAJORS) {
        if (!allowsMajor(pkg.peerDependencies.react, major)) continue
        const react = `^${major}`
        include.push({
          package: pkg.name,
          node: PRIMARY_NODE,
          react,
          label: `${pkg.name} · node ${PRIMARY_NODE} · react ${major}`,
        })
      }
    }
  }
}

const json = JSON.stringify({ include })
console.log(json)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${json}\n`)
