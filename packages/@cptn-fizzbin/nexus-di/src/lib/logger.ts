/**
 * Minimal logging interface accepted by {@link ContextBuilder}.
 * @public
 */
export interface Logger {
  error: (message: string) => void
  warn: (message: string) => void
  info: (message: string) => void
  debug: (message: string) => void
}

/**
 * No-op logger used when no custom {@link Logger} is provided to {@link ContextBuilder}.
 * @public
 */
export const defaultLogger: Logger = {
  error: () => {},
  warn: () => {},
  info: () => {},
  debug: () => {},
}
