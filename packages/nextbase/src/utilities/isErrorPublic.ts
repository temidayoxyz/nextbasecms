import type { SanitizedConfig } from '../config/types.js'

import { httpStatus } from './httpStatus.js'

type NextbaseError = {
  isPublic?: boolean
  status?: number
} & Error

/**
 * Determines if an error should be shown to the user.
 */
export function isErrorPublic(error: Error, config: SanitizedConfig) {
  const nextbaseError = error as NextbaseError

  if (config.debug) {
    return true
  }
  if (nextbaseError.isPublic === true) {
    return true
  }
  if (nextbaseError.isPublic === false) {
    return false
  }
  if (nextbaseError.status && nextbaseError.status !== httpStatus.INTERNAL_SERVER_ERROR) {
    return true
  }

  return false
}
