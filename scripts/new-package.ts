#!/usr/bin/env tsx

/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { execSync } from "node:child_process"
import type { Dirent } from "node:fs"
import { access, cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import * as clack from "@clack/prompts"
import { Command, Option } from "commander"

import { WORKSPACE_ROOT } from "./lib/package-utils.ts"

const SCOPE = "@cptn-fizzbin/"
const TEMPLATES_DIR = resolve(WORKSPACE_ROOT, "packages/@template")
const PACKAGES_DIR = resolve(WORKSPACE_ROOT, "packages/@cptn-fizzbin")

/**
 * A package "type" corresponds 1:1 with a `packages/@template/<type>-library`
 * directory, so adding a new template automatically makes it available here
 * without any changes to this script.
 */
async function getAvailableTypes(): Promise<string[]> {
  const entries: Dirent[] = await readdir(TEMPLATES_DIR, { withFileTypes: true })

  return entries
    .filter((entry) => entry.isDirectory() && entry.name.endsWith("-library"))
    .map((entry) => entry.name.replace(/-library$/, ""))
    .sort()
}

function exec(cmd: string): void {
  console.log(`\n$ ${cmd}`)
  execSync(cmd, { cwd: WORKSPACE_ROOT, stdio: "inherit" })
}

function validatePackageName(name: string): string | undefined {
  if (!name.startsWith(SCOPE)) {
    return `Package name must start with "${SCOPE}"`
  }

  const localName = name.slice(SCOPE.length)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(localName)) {
    return `"${localName}" must be lowercase, alphanumeric, and dash-separated`
  }

  return undefined
}

async function resolveType(cliType: string | undefined, availableTypes: string[]): Promise<string> {
  if (cliType) {
    if (!availableTypes.includes(cliType)) {
      clack.cancel(`Unknown package type "${cliType}". Available types: ${availableTypes.join(", ")}`)
      process.exit(1)
    }
    return cliType
  }

  const selected = await clack.select({
    message: "What type of package do you want to create?",
    options: availableTypes.map((type) => ({ label: type, value: type })),
  })

  if (clack.isCancel(selected)) {
    clack.cancel("No package type selected.")
    process.exit(1)
  }

  return selected
}

async function resolveName(cliName: string | undefined): Promise<string> {
  if (cliName) {
    const result = validatePackageName(cliName)
    if (result) {
      clack.cancel(result)
      process.exit(1)
    }
    return cliName
  }

  const name = await clack.text({
    message: `What is the name of the package? (must start with "${SCOPE}")`,
    placeholder: SCOPE,
    validate: validatePackageName,
  })

  if (clack.isCancel(name)) {
    clack.cancel("No package name provided.")
    process.exit(1)
  }

  return name
}

/**
 * Copies the chosen template into `packages/@cptn-fizzbin/<localName>`,
 * excluding build artifacts and installed dependencies, then rewrites the
 * template placeholders (package name, repository URL, API report header)
 * to match the newly generated package.
 */
async function scaffoldPackage(type: string, name: string): Promise<string> {
  const localName = name.slice(SCOPE.length)
  const templateDir = resolve(TEMPLATES_DIR, `${type}-library`)
  const targetDir = resolve(PACKAGES_DIR, localName)

  const alreadyExists = await access(targetDir).then(() => true, () => false)
  if (alreadyExists) {
    clack.cancel(`${targetDir} already exists.`)
    process.exit(1)
  }

  await mkdir(PACKAGES_DIR, { recursive: true })

  await cp(templateDir, targetDir, {
    recursive: true,
    filter: (source) => {
      const base = source.split("/").pop() ?? ""
      return !["dist", "types", "node_modules"].includes(base)
    },
  })

  const pkgFile = resolve(targetDir, "package.json")
  const pkgJson = JSON.parse(await readFile(pkgFile, "utf8"))
  pkgJson.name = name
  if (pkgJson.repository?.directory) {
    pkgJson.repository.directory = pkgJson.repository.directory.replace("<PACKAGE_NAME>", localName)
  }
  await writeFile(pkgFile, `${JSON.stringify(pkgJson, null, 2)}\n`)

  const apiReportFile = resolve(targetDir, "package.api.md")
  const apiReportContents = await readFile(apiReportFile, "utf8").catch(() => undefined)
  if (apiReportContents) {
    await writeFile(
      apiReportFile,
      apiReportContents.replace(`@template/${type}-library`, name))
  }

  return targetDir
}

async function main(): Promise<void> {
  const availableTypes = await getAvailableTypes()

  const program = new Command()
    .name("new")
    .description("Scaffold a new package from a @template/* package template")
    .addOption(new Option("--name <name>", `package name, must start with "${SCOPE}"`))
    .addOption(new Option("--commit", "commit the generated package after running").default(false))

  for (const type of availableTypes) {
    program.addOption(new Option(`--${type}`, `create a new ${type} package`))
  }

  program.parse()
  const opts = program.opts<{ name?: string; commit: boolean } & Record<string, boolean | undefined>>()

  const selectedTypes = availableTypes.filter((type) => opts[type])

  clack.intro("new-package")

  if (selectedTypes.length > 1) {
    clack.cancel(`Only one package type may be specified, got: ${selectedTypes.join(", ")}`)
    process.exit(1)
  }

  const type = await resolveType(selectedTypes[0], availableTypes)
  const name = await resolveName(opts.name)

  const targetDir = await scaffoldPackage(type, name)
  clack.outro(`✅ Created ${name} at ${targetDir}`)

  exec("yarn install")
  exec("yarn dedupe")

  if (opts.commit) {
    exec(`git add "${targetDir}" package.json yarn.lock`)
    exec(`git commit -m "chore: scaffold new ${type} package ${name}"`)
  }
}

await main()
