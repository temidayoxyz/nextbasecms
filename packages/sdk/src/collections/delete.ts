import type { CollectionSlug, NextbaseTypesShape, SelectType, TypedLocale, Where } from 'nextbase'

import type { NextbaseSDK } from '../index.js'
import type {
  BulkOperationResult,
  PopulateType,
  SelectFromCollectionSlug,
  TransformCollectionWithSelect,
} from '../types.js'

import { encodePathSegment } from '../utilities/encodePathSegment.js'

export type DeleteBaseOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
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
  draft?: boolean
  /**
   * Specify a [fallback locale](/docs/configuration/localization) to use for any returned documents.
   */
  fallbackLocale?: false | TypedLocale<T>
  /**
   * Specify [locale](/docs/configuration/localization) for any returned documents.
   */
  locale?: TypedLocale<T>
  /**
   * Specify [populate](/docs/queries/select#populate) to control which fields to include to the result from populated documents.
   */
  populate?: PopulateType<T>
  /**
   * Specify [select](/docs/queries/select) to control which fields to include to the result.
   */
  select?: TSelect
  /**
   * When the collection has `trash` enabled: use with the REST API semantics for permanent delete vs bulk operations on trashed docs.
   * @default false
   */
  trash?: boolean
}

export type DeleteByIDOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
> = {
  /**
   * The ID of the document to delete.
   */
  id: number | string

  where?: never
} & DeleteBaseOptions<T, TSlug, TSelect>

export type DeleteManyOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
> = {
  id?: never
  /**
   * A filter [query](/docs/queries/overview)
   */
  where: Where
} & DeleteBaseOptions<T, TSlug, TSelect>

export type DeleteOptions<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
> = DeleteByIDOptions<T, TSlug, TSelect> | DeleteManyOptions<T, TSlug, TSelect>

export async function deleteOperation<
  T extends NextbaseTypesShape,
  TSlug extends CollectionSlug<T>,
  TSelect extends SelectFromCollectionSlug<T, TSlug>,
>(
  sdk: NextbaseSDK<T>,
  options: DeleteOptions<T, TSlug, TSelect>,
  init?: RequestInit,
): Promise<
  BulkOperationResult<T, TSlug, TSelect> | TransformCollectionWithSelect<T, TSlug, TSelect>
> {
  const response = await sdk.request({
    args: options,
    init,
    method: 'DELETE',
    path: `/${encodePathSegment({ segment: options.collection })}${options.id ? `/${encodePathSegment({ segment: options.id })}` : ''}`,
  })

  const json = await response.json()

  if (options.id) {
    return json.doc
  }

  return json
}
