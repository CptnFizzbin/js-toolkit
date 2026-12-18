/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
