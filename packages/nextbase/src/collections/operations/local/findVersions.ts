import type { PaginatedDocs } from '../../../database/types.js'
import type {
  CollectionSlug,
  FindOptions,
  Nextbase,
  RequestContext,
  TypedLocale,
  User,
} from '../../../index.js'
import type { NextbaseRequest, PopulateType, SelectType, Sort, Where } from '../../../types/index.js'
import type { SharedLocalAPIOptions } from '../../../types/operations.js'
import type { CreateNextbaseRequestArgs } from '../../../utilities/createNextbaseRequest.js'
import type { TypeWithVersion } from '../../../versions/types.js'
import type { DataFromCollectionSlug, DraftFlagFromCollectionSlug } from '../../config/types.js'

import { APIError } from '../../../errors/index.js'
import { createNextbaseRequest } from '../../../utilities/createNextbaseRequest.js'
import { findVersionsOperation } from '../findVersions.js'

type BaseOptions<TSlug extends CollectionSlug> = {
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
   * [Control auto-population](/docs/queries/depth) of nested relationship and upload fields.
   */
  depth?: number
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale
  /**
   * The maximum related documents to be returned.
   * Defaults unless `defaultLimit` is specified for the collection config
   * @default 10
   */
  limit?: number
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: 'all' | TypedLocale
  /**
   * Get a specific page number
   * @default 1
   */
  page?: number
  /**
   * Set to `false` to return all documents and avoid querying for document counts which introduces some overhead.
   * You can also combine that property with a specified `limit` to limit documents but avoid the count query.
   */
  pagination?: boolean
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType
  /**
   * The `NextbaseRequest` object. You can pass it to thread the current [transaction](/docs/database/transactions), user and locale to the operation.
   * Recommended to pass when using the Local API from hooks, as usually you want to execute the operation within the current transaction.
   */
  req?: Partial<NextbaseRequest>
  /**
   * Opt-in to receiving hidden fields. By default, they are hidden from returned documents in accordance to your config.
   * @default false
   */
  showHiddenFields?: boolean
  /**
   * Sort the documents, can be a string or an array of strings
   * @example '-version.createdAt' // Sort DESC by createdAt
   * @example ['version.group', '-version.createdAt'] // sort by 2 fields, ASC group and DESC createdAt
   */
  sort?: Sort
  /**
   * When set to `true`, the query will include both normal and trashed (soft-deleted) documents.
   * To query only trashed documents, pass `trash: true` and combine with a `where` clause filtering by `deletedAt`.
   * By default (`false`), the query will only include normal documents and exclude those with a `deletedAt` field.
   *
   * This argument has no effect unless `trash` is enabled on the collection.
   * @default false
   */
  trash?: boolean
  /**
   * If you set `overrideAccess` to `false`, you can pass a user to use against the access control checks.
   */
  user?: null | User
  /**
   * A filter [query](/docs/queries/overview)
   */
  where?: Where
} & Pick<FindOptions<TSlug, SelectType>, 'select'> &
  Pick<SharedLocalAPIOptions, 'overrideAccess'>

export type Options<TSlug extends CollectionSlug> = BaseOptions<TSlug> &
  DraftFlagFromCollectionSlug<TSlug>

export async function findVersionsLocal<TSlug extends CollectionSlug>(
  nextbase: Nextbase,
  options: Options<TSlug>,
): Promise<PaginatedDocs<TypeWithVersion<DataFromCollectionSlug<TSlug>>>> {
  const {
    collection: collectionSlug,
    depth,
    limit,
    overrideAccess = false,
    page,
    pagination = true,
    populate,
    select,
    showHiddenFields,
    sort,
    trash = false,
    where,
  } = options

  const collection = nextbase.collections[collectionSlug]

  if (!collection) {
    throw new APIError(
      `The collection with slug ${String(collectionSlug)} can't be found. Find Versions Operation.`,
    )
  }

  return findVersionsOperation({
    collection,
    depth,
    limit,
    overrideAccess,
    page,
    pagination,
    populate,
    req: await createNextbaseRequest({
      ...(options as Omit<CreateNextbaseRequestArgs, 'nextbase'>),
      nextbase,
    }),
    select,
    showHiddenFields,
    sort,
    trash,
    where,
  })
}
