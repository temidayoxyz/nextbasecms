import type { CollectionSlug, NextbaseTypesShape, TypedLocale } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromCollectionSlug, PopulateType } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type RestoreVersionByIDOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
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
   * Whether the document should be queried from the versions table/collection or not. [More](/docs/versions/drafts#draft-api)
   */
  draft?: boolean
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale<T>
  /**
   * The ID of the version to restore.
   */
  id: number | string
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: 'all' | TypedLocale<T>
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType<T>
}

export async function restoreVersion<T extends NextbaseTypesShape, TSlug extends CollectionSlug<T>>(
  sdk: NextbaseSDK<T>,
  options: RestoreVersionByIDOptions<T, TSlug>,
  init?: RequestInit,
): Promise<DataFromCollectionSlug<T, TSlug>> {
  const response = await sdk.request({
    args: options,
    init,
    method: 'POST',
    path: `/${encodePathSegment({ segment: options.collection })}/versions/${encodePathSegment({ segment: options.id })}`,
  })

  return response.json()
}
