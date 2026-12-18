/** @public */
export enum ContextEvent {
  cleanup = "cleanup",
}

/** @public */
export type ContextEventUnsub = () => void

/** @public */
export type ContextEventHandler = () => void | Promise<void>

/** @public */
export interface ContextEventEmitter {
  on(event: ContextEvent, handlerFn: ContextEventHandler): ContextEventUnsub
}
