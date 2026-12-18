/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ContextBuilder } from "./contextBuilder.ts"

/**
 * A registration callback that adds a cohesive group of services to a builder. Call it with the
 * builder: `userServices(builder)`.
 * @public
 */
export type ContextProvider<TScopes extends string> = (ctx: ContextBuilder<TScopes>) => void
