import type {
  ApplyDisableErrors,
  CollectionSlug,
  FindOptions,
  NextbaseTypesShape,
  SelectType,
  TypedLocale,
} from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type {
  JoinQuery,
  PopulateType,
  SelectFromCollectionSlug,
  TransformCollectionWithSelect,
} from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type FindByIDOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TDisableErrors extends boolean,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
> = {
  /**
   * the Collection slug to operate against.
   */
  collection: TSlug
  /**
   * [Control auto-population](/docs/queries/depth) of nested relationship and upload fields.
   */
  depth?: number
  /**
   * When set to `true`, errors will not be thrown.
   * `null` will be returned instead, if the document on this ID was not found.
   */
  disableErrors?: TDisableErrors
  /**
   * Whether the document should be queried from the versions table/collection or not. [More](/docs/versions/drafts#draft-api)
   */
  draft?: boolean
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale<T>
  /**
   * The ID of the document to find.
   */
  id: number | string
  /**
   * The [Join Field Query](/docs/fields/join#query-options).
   * Pass `false` to disable all join fields from the result.
   */
  joins?: JoinQuery<T, TSlug>
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: 'all' | TypedLocale<T>
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType<T>
  /**
   * When `true`, returns the document even if it is trashed. No effect unless the collection has `trash` enabled.
   * @default false
   */
  trash?: boolean
} & Pick<FindOptions<TSlug, SelectType & TSelect>, 'select'>

export async function findByID<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TDisableErrors extends boolean,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
>(
  sdk: NextbaseSDK<T>,
  options: FindByIDOptions<T, TSlug, TDisableErrors, TSelect>,
  init?: RequestInit,
): Promise<ApplyDisableErrors<TransformCollectionWithSelect<T, TSlug, TSelect>, TDisableErrors>> {
  try {
    const response = await sdk.request({
      args: options,
      init,
      method: 'GET',
      path: `/${encodePathSegment({ segment: options.collection })}/${encodePathSegment({ segment: options.id })}`,
    })

    return response.json()
  } catch (err) {
    if (options.disableErrors) {
      // @ts-expect-error generic nullable
      return null
    }

    throw err
  }
}
