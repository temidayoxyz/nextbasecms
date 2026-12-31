import type {
  AuthCollectionSlug,
  AuthOperationsFromCollectionSlug,
  Nextbase,
  RequestContext,
} from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { unlockOperation } from '../unlock.js'

export type Options<TSlug extends AuthCollectionSlug> = {
  collection: TSlug
  context?: RequestContext
  data: AuthOperationsFromCollectionSlug<TSlug>['unlock']
  req?: Partial<NextbaseRequest>
} & Pick<SharedLocalAPIOptions, 'overrideAccess'>

export async function unlockLocal<TSlug extends AuthCollectionSlug>(
  nextbase: Nextbase,
  options: Options<TSlug>,
): Promise<boolean> {
  const { collection: collectionSlug, data, overrideAccess = false } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(collectionSlug)} can't be found. Unlock Operation.`,
    )
  }

  return unlockOperation<TSlug>({
    collection,
    data,
    overrideAccess,
    req: await createNextbaseRequest({ ...options, nextbase }),
  })
}
