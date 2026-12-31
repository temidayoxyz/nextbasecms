import type { CollectionSlug, Nextbase, RequestContext, TypedLocale, User } from '../../../index.js'
import type { NextbaseRequest, Where } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'
import type { CreateNextbaseRequestArgs } from '../../../utilities/createNextbaseRequest.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { countVersionsOperation } from '../countVersions.js'

export type CountVersionsOptions<TSlug extends CollectionSlug> = {
  /**
   * the Collection slug to operate against.
   */
  collection: TSlug
  /**
   * [Context](/docs/hooks/context), which will then be passed to `context` and `req.context`,
   * which can be read by hooks. Useful if you want to pass additional information to the hooks which
   * shouldn't be necessarily part of the document, for example a `triggerBeforeChange` option which can be read by the BeforeChange hook
   * to determine if it should run or not.
   */
  context?: RequestContext
  /**
   * When set to `true`, errors will not be thrown.
   */
  disableErrors?: boolean
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: TypedLocale
  /**
   * The `NextbaseRequest` object. You can pass it to thread the current [transaction](/docs/database/transactions), user and locale to the operation.
   * Recommended to pass when using the Local API from hooks, as usually you want to execute the operation within the current transaction.
   */
  req?: Partial<NextbaseRequest>
  /**
   * If you set `overrideAccess` to `false`, you can pass a user to use against the access control checks.
   */
  user?: null | User
  /**
   * A filter [query](/docs/queries/overview)
   */
  where?: Where
} & Pick<SharedLocalAPIOptions, 'overrideAccess'>

export async function countVersionsLocal<TSlug extends CollectionSlug>(
  nextbase: Nextbase,
  options: CountVersionsOptions<TSlug>,
): Promise<{ totalDocs: number }> {
  const { collection: collectionSlug, disableErrors, overrideAccess = false, where } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(collectionSlug)} can't be found. Count Versions Operation.`,
    )
  }

  return countVersionsOperation<TSlug>({
    collection,
    disableErrors,
    overrideAccess,
    req: await createNextbaseRequest({
      ...(options as Omit<CreateNextbaseRequestArgs, 'nextbase'>),
      nextbase,
    }),
    where,
  })
}
