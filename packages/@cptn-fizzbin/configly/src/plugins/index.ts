/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { envVariables } from "./envVariables.ts"
import { resolveFilepath } from "./resolveFilepath.ts"
import { serviceOverrides } from "./serviceOverrides.ts"

export type * from "./configlyPlugin.ts"
export * from "./envVariables.ts"
export * from "./serviceOverrides.ts"
export * from "./resolveFilepath.ts"

/** @public */
export const plugins = {
  envVariables,
  serviceOverrides,
  resolveFilepath,
}

/**
 * @deprecated Use {@link plugins}.
 * @public
 */
export const middleware = plugins
