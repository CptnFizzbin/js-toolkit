/** Writes a line of progress to stdout. */
export function log(message: string): void {
  process.stdout.write(`${message}\n`)
}

/** Writes a problem to stderr. */
export function warn(message: string): void {
  process.stderr.write(`${message}\n`)
}
