import type {
  AuthCollectionSlug,
  AuthOperationsFromCollectionSlug,
  Nextbase,
  RequestContext,
} from '../../../index.js'
import type { NextbaseRequest } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'
import type { LoginResult } from '../login.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { loginOperation } from '../login.js'

export type Options<TSlug extends AuthCollectionSlug> = {
  collection: TSlug
  context?: RequestContext
  data: AuthOperationsFromCollectionSlug<TSlug>['login']
  depth?: number
  fallbackLocale?: string
  locale?: string
  req?: Partial<NextbaseRequest>
  showHiddenFields?: boolean
  trash?: boolean
} & Pick<SharedLocalAPIOptions, 'overrideAccess'>

export async function loginLocal<TSlug extends AuthCollectionSlug>(
  nextbase: Nextbase,
  options: Options<TSlug>,
): Promise<LoginResult<TSlug>> {
  const {
    collection: collectionSlug,
    data,
    depth,
    overrideAccess = false,
    showHiddenFields,
  } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(collectionSlug)} can't be found. Login Operation.`,
    )
  }

  const args = {
    collection,
    data,
    depth,
    overrideAccess,
    req: await createNextbaseRequest({ ...options, nextbase }),
    showHiddenFields,
  }

  const result = await loginOperation<TSlug>(args)

  if (collection.config.auth.removeTokenFromResponses) {
    delete result.refreshToken
    delete result.token
  }

  return result
}
