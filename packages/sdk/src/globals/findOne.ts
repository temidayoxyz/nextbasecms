import type { GlobalSlug, NextbaseTypesShape, SelectType, TypedLocale } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { PopulateType, SelectFromGlobalSlug, TransformGlobalWithSelect } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type FindGlobalOptions<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
  TSelect = SelectFromGlobalSlug<T, TSlug>,
> = {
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
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: 'all' | TypedLocale<T>
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType<T>
  /**
   * Specify [select](/docs/queries/select) to control which fields to include to the result.
   */
  select?: TSelect
  /**
   * the Global slug to operate against.
   */
  slug: TSlug
}

export async function findGlobal<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
  TSelect extends SelectFromGlobalSlug<T, TSlug>,
>(
  sdk: NextbaseSDK<T>,
  options: FindGlobalOptions<T, TSlug, TSelect>,
  init?: RequestInit,
): Promise<TransformGlobalWithSelect<T, TSlug, TSelect>> {
  const response = await sdk.request({
    args: options,
    init,
    method: 'GET',
    path: `/globals/${encodePathSegment({ segment: options.slug })}`,
  })

  return response.json()
}
