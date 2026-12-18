/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { getErrorMessage } from "./getErrorMessage.ts"
import { isError } from "./isError.ts"
import { isErrorLike } from "./isErrorLike.ts"
import { stringifyError } from "./stringifyError.ts"
import { toError } from "./toError.ts"
import { toErrorLike } from "./toErrorLike.ts"

/** @public */
export const ErrorUtils = {
  isError,
  isErrorLike,
  toError,
  toErrorLike,
  getErrorMessage,
  stringifyError,
}
