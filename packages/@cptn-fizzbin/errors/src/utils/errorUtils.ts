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
