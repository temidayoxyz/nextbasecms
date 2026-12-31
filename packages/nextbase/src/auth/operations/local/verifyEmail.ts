import type { AuthCollectionSlug, Nextbase, RequestContext } from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { verifyEmailOperation } from '../verifyEmail.js'

export type Options<TSlug extends AuthCollectionSlug> = {
  collection: TSlug
  context?: RequestContext
  req?: Partial<NextbaseRequest>
  token: string
}

export async function verifyEmailLocal<T extends AuthCollectionSlug>(
  nextbase: Nextbase,
  options: Options<T>,
): Promise<boolean> {
  const { collection: collectionSlug, token } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(collectionSlug)} can't be found. Verify Email Operation.`,
    )
  }

  return verifyEmailOperation({
    collection,
    req: await createNextbaseRequest({ ...options, nextbase }),
    token,
  })
}
