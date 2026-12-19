#!/usr/bin/env node
// Enforces the release rules on a pull request:
//
//   1. Package versions may only change in the release PR (the one the Version workflow
//      opens from `changeset-release/main`, from this repository), never in a regular PR.
//   2. The release PR must be a fast-forward of main: main's tip must be an ancestor of the
//      PR head, i.e. the branch is exactly main plus the version commit(s) and not behind.
//
// Env: BASE_SHA (PR base), HEAD_SHA (PR head), IS_RELEASE_PR ("true" for the release PR),
//      MAIN_REF (ref of main to compare against for rule 2, default origin/main).
import { execFileSync } from "node:child_process"

const { BASE_SHA, HEAD_SHA, IS_RELEASE_PR, MAIN_REF = "origin/main" } = process.env
if (!BASE_SHA || !HEAD_SHA) {
  console.error("BASE_SHA and HEAD_SHA are required")
  process.exit(2)
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim()
const isRelease = IS_RELEASE_PR === "true"
const errors = []

// Rule 1: version changes
const forkPoint = git("merge-base", BASE_SHA, HEAD_SHA)
const changed = git("diff", "--name-only", "--diff-filter=M", forkPoint, HEAD_SHA, "--", "package.json", "**/package.json")
  .split("\n")
  .filter(Boolean)

const versionChanges = []
for (const file of changed) {
  const version = (sha) => {
    try {
      return JSON.parse(git("show", `${sha}:${file}`)).version
    } catch {
      return undefined
    }
  }
  const before = version(forkPoint)
  const after = version(HEAD_SHA)
  if (before !== after) versionChanges.push(`${file}: ${before} -> ${after}`)
}

if (versionChanges.length > 0 && !isRelease) {
  errors.push(
    "Package versions can only be changed by the release PR (branch changeset-release/main), " +
      "which the Version workflow opens from pending changesets. Add a changeset instead:\n  " +
      versionChanges.join("\n  "),
  )
}
if (isRelease && versionChanges.length === 0) {
  console.warn("Release PR contains no version changes.")
}

// Rule 2: the release PR must fast-forward from main
if (isRelease) {
  try {
    git("merge-base", "--is-ancestor", MAIN_REF, HEAD_SHA)
  } catch {
    errors.push(
      `The release PR is not a fast-forward of ${MAIN_REF}: main has commits the branch lacks. ` +
        "The Version workflow regenerates the PR on every push to main; wait for it to update the branch.",
    )
  }
}

if (errors.length > 0) {
  for (const e of errors) console.error(`::error::${e}`)
  process.exit(1)
}
console.log(isRelease ? "Release PR is a fast-forward of main." : "No version changes.")
