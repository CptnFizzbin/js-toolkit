/** @public */
export interface VcrLogger {
  debug: (message: string) => void
}

/** @public */
export const noopVcrLogger: VcrLogger = {
  debug: () => {},
}
