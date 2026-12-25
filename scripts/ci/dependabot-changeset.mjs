// Writes a patch changeset covering every public workspace package whose package.json a
// Dependabot PR touched. Private packages are left out: Changesets ignores them, and rejects a
// changeset that mixes ignored and not ignored packages. Run from the root of the PR checkout.
//   BASE_SHA  PR base commit (required)
//   PR_NUMBER PR number, used for the changeset file name (required)
//   PR_TITLE  PR title, used as the changeset summary
// Prints "created <file>" or "skipped" so the workflow can tell whether to commit.
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

const { BASE_SHA, PR_NUMBER, PR_TITLE } = process.env
if (!BASE_SHA || !PR_NUMBER) throw new Error("BASE_SHA and PR_NUMBER are required")

const changed = execFileSync("git", ["diff", "--name-only", `${BASE_SHA}...HEAD`], { encoding: "utf8" })
  .split("\n")
  .filter((file) => /^packages\/.+\/package\.json$/.test(file))

const names = changed
  .filter((file) => existsSync(file))
  .map((file) => JSON.parse(readFileSync(file, "utf8")))
  .filter((pkg) => !pkg.private)
  .map((pkg) => pkg.name)
  .filter(Boolean)
  .sort()

if (names.length === 0) {
  console.log("skipped")
  process.exit(0)
}

const summary = (PR_TITLE ?? "Update dependencies").replace(/\s+/g, " ").trim()
const file = `.changeset/dependabot-${PR_NUMBER}.md`
const front = names.map((name) => `"${name}": patch`).join("\n")
writeFileSync(file, `---\n${front}\n---\n\n${summary}\n`)
console.log(`created ${file}`)
