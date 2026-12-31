import type { GlobalSlug, NextbaseTypesShape, TypedLocale } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromGlobalSlug, PopulateType } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type RestoreGlobalVersionByIDOptions<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
> = {
  /**
   * [Control auto-population](/docs/queries/depth) of nested relationship and upload fields.
   */
  depth?: number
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
  /**
   * the Global slug to operate against.
   */
  slug: TSlug
}

export async function restoreGlobalVersion<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
>(
  sdk: NextbaseSDK<T>,
  options: RestoreGlobalVersionByIDOptions<T, TSlug>,
  init?: RequestInit,
): Promise<DataFromGlobalSlug<T, TSlug>> {
  const response = await sdk.request({
    args: options,
    init,
    method: 'POST',
    path: `/globals/${encodePathSegment({ segment: options.slug })}/versions/${encodePathSegment({ segment: options.id })}`,
  })

  const { doc } = await response.json()

  return doc
}
