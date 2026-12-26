// Installs a package's packed tarball (and those of its workspace dependencies) into an empty
// project, as a consumer would, then loads every published entry point with `import` and, where
// the package ships CommonJS, `require`. Run it on each runtime the package supports.
//
//   node scripts/ci/smoke.mjs <package-name> <tarball-dir>
//
// Set REACT to a version range (e.g. "^18") to install that React alongside the package.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const [target, tarballDir] = process.argv.slice(2)
if (!target || !tarballDir) throw new Error("usage: smoke.mjs <package-name> <tarball-dir>")

const root = new URL("../../packages", import.meta.url).pathname
const packages = new Map()
for (const scope of readdirSync(root)) {
  for (const dir of readdirSync(join(root, scope))) {
    try {
      const pkg = JSON.parse(readFileSync(join(root, scope, dir, "package.json"), "utf8"))
      packages.set(pkg.name, pkg)
    } catch {
      // not a package
    }
  }
}

// The workspace packages a consumer would pull in. They're installed from the tarballs too, so
// nothing resolves to a previously published version.
const closure = new Set([target])
for (const name of closure) {
  const { dependencies, peerDependencies } = packages.get(name)
  for (const dep of Object.keys({ ...dependencies, ...peerDependencies })) {
    if (packages.has(dep)) closure.add(dep)
  }
}

const project = mkdtempSync(join(tmpdir(), "smoke-"))
writeFileSync(join(project, "package.json"), JSON.stringify({ name: "smoke", private: true }))

const specs = [...closure].map((name) => resolve(tarballDir, `${name.replace("/", "-")}.tgz`))
if (process.env.REACT) specs.push(`react@${process.env.REACT}`, `react-dom@${process.env.REACT}`)

const run = (command, args) => execFileSync(command, args, { cwd: project, stdio: "inherit" })
run("npm", ["install", "--no-audit", "--no-fund", ...specs])

const { publishConfig } = packages.get(target)
const esm = []
const cjs = []
for (const [subpath, entry] of Object.entries(publishConfig?.exports ?? {})) {
  if (subpath.endsWith(".json")) continue
  const specifier = target + subpath.slice(1)
  esm.push(`await import("${specifier}")`)
  if (entry.require) cjs.push(`require("${specifier}")`)
}

for (const [file, lines] of [["load.mjs", esm], ["load.cjs", cjs]]) {
  if (lines.length === 0) continue
  writeFileSync(join(project, file), lines.join("\n"))
  run(process.execPath, [file])
  console.log(`${file}: loaded ${String(lines.length)} entry point(s) of ${target} on ${String(process.version)}`)
}
