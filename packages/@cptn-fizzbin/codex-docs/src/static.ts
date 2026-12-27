import { cp, glob, stat } from "node:fs/promises"
import { resolve, sep } from "node:path"

/** The files under `directory`, relative to it with `/` separators, dotfiles included. */
export async function listFiles(directory: string): Promise<string[]> {
  const files: string[] = []
  for await (const entry of glob(["**/*", "**/.*", "**/.*/**/*"], { cwd: directory })) {
    if ((await stat(resolve(directory, entry))).isFile()) files.push(entry.split(sep).join("/"))
  }

  return [...new Set(files)].sort()
}

/** Copies a directory's contents into `outDir` as they are. */
export async function copyStatic(directory: string, outDir: string): Promise<string[]> {
  const info = await stat(directory).catch(() => undefined)
  if (!info?.isDirectory()) throw new Error(`staticDir is not a directory: ${directory}`)
  await cp(directory, outDir, { recursive: true, dereference: true })

  return listFiles(directory)
}
