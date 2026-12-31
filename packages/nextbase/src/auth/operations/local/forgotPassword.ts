import type { AuthCollectionSlug, Nextbase, RequestContext } from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'
import type { Result } from '../forgotPassword.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { forgotPasswordOperation } from '../forgotPassword.js'

export type Options<TSlug extends AuthCollectionSlug> = {
  collection: TSlug
  context?: RequestContext
  data: {
    email: string
  }
  disableEmail?: boolean
  expiration?: number
  req?: Partial<NextbaseRequest>
} & Pick<SharedLocalAPIOptions, 'overrideAccess'>

export async function forgotPasswordLocal<T extends AuthCollectionSlug>(
  nextbase: Nextbase,
  options: Options<T>,
): Promise<Result> {
  const {
    collection: collectionSlug,
    data,
    disableEmail,
    expiration,
    overrideAccess = false,
  } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(
        collectionSlug,
      )} can't be found. Forgot Password Operation.`,
    )
  }

  return forgotPasswordOperation({
    collection,
    data,
    disableEmail,
    expiration,
    overrideAccess,
    req: await createNextbaseRequest({ ...options, nextbase }),
  }) as Promise<Result>
}
