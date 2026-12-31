import type {
  ApplyDisableErrors,
  GlobalSlug,
  NextbaseTypesShape,
  SelectType,
  TypedLocale,
  TypeWithVersion,
} from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type { DataFromGlobalSlug, PopulateType } from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type FindGlobalVersionByIDOptions<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
  TDisableErrors extends boolean,
> = {
  /**
   * [Control auto-population](/docs/queries/depth) of nested relationship and upload fields.
   */
  depth?: number
  /**
   * When set to `true`, errors will not be thrown.
   * `null` will be returned instead, if the document on this ID was not found.
   */
  disableErrors?: TDisableErrors
  draft?: boolean
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale<T>
  /**
   * The ID of the version to find.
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
   * Specify [select](/docs/queries/select) to control which fields to include to the result.
   */
  select?: SelectType
  /**
   * the Global slug to operate against.
   */
  slug: TSlug
}

export async function findGlobalVersionByID<
  T extends NextbaseTypesShape,
  TSlug extends GlobalSlug<T>,
  TDisableErrors extends boolean,
>(
  sdk: NextbaseSDK<T>,
  options: FindGlobalVersionByIDOptions<T, TSlug, TDisableErrors>,
  init?: RequestInit,
): Promise<ApplyDisableErrors<TypeWithVersion<DataFromGlobalSlug<T, TSlug>>, TDisableErrors>> {
  try {
    const response = await sdk.request({
      args: options,
      init,
      method: 'GET',
      path: `/globals/${encodePathSegment({ segment: options.slug })}/versions/${encodePathSegment({ segment: options.id })}`,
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
