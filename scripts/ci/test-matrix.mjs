#!/usr/bin/env node
// Emits the GitHub Actions test matrix as JSON on stdout (and to $GITHUB_OUTPUT).
//
// - Every public package is tested on each Node version below.
// - Packages with a `react` peer dependency are additionally tested against the
//   last three React minors (on the primary Node version only, to bound job count).
import { appendFileSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

// Last three LTS lines (Node 26 "Lithium", 24 "Krypton", 22 "Jod") plus the newest release.
const NODE_VERSIONS = ["22", "24", "26", "latest"]
const PRIMARY_NODE = "24"
const REACT_VERSIONS = ["~19.3.0", "~19.2.0", "~19.1.0"]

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
      for (const react of REACT_VERSIONS) {
        include.push({
          package: pkg.name,
          node: PRIMARY_NODE,
          react,
          label: `${pkg.name} · node ${PRIMARY_NODE} · react ${react.replace("~", "")}`,
        })
      }
    }
  }
}

const json = JSON.stringify({ include })
console.log(json)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${json}\n`)
