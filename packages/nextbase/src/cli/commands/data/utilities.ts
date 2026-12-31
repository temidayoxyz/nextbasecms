/* eslint-disable no-console */
import type {
  CollectionSlug,
  GlobalSlug,
  Nextbase,
  NextbaseRequest,
  PopulateType,
  SelectType,
} from '../../../index.js'

import { ValidationError } from '../../../errors/ValidationError.js'
import {
  getCollectionInputSchema,
  getGlobalInputSchema,
} from '../../../utilities/entityInputSchema/getEntityInputSchema.js'
import {
  getCollectionVirtualFieldNames,
  getGlobalVirtualFieldNames,
  stripVirtualFields,
} from '../../../utilities/getVirtualFieldNames.js'
import { transformPointDataToNextbase } from '../../../utilities/transformPointDataToNextbase.js'

export {
  validateCollectionData,
  validateGlobalData,
} from '../../../utilities/entityInputSchema/validateEntityData.js'

export const getCollectionValidationResult = ({
  slug,
  error,
  req,
}: {
  error: unknown
  req: NextbaseRequest
  slug: CollectionSlug
}) => {
  if (!(error instanceof ValidationError)) {
    return undefined
  }

  const schema = getCollectionInputSchema({ collectionSlug: slug, req })

  return { slug, errors: error.data.errors, ...(schema ? { schema } : {}) }
}

export const getGlobalValidationResult = ({
  slug,
  error,
  req,
}: {
  error: unknown
  req: NextbaseRequest
  slug: GlobalSlug
}) => {
  if (!(error instanceof ValidationError)) {
    return undefined
  }

  const schema = getGlobalInputSchema({ globalSlug: slug, req })

  return { slug, errors: error.data.errors, ...(schema ? { schema } : {}) }
}

export const getCollectionSchema = ({ slug, req }: { req: NextbaseRequest; slug: CollectionSlug }) =>
  getCollectionInputSchema({ collectionSlug: slug, req })

export const getReadOptions = (options: {
  depth: number
  fallbackLocale?: false | string
  locale?: string
  overrideAccess: boolean
  populate?: PopulateType
  select?: SelectType
  showHiddenFields?: boolean
}) => ({
  depth: options.depth,
  fallbackLocale: options.fallbackLocale,
  locale: options.locale,
  overrideAccess: options.overrideAccess,
  populate: options.populate,
  select: options.select,
  showHiddenFields: options.showHiddenFields,
})

export const prepareCollectionData = ({
  collection,
  data,
  nextbase,
}: {
  collection: CollectionSlug
  data: Record<string, unknown>
  nextbase: Nextbase
}): Record<string, unknown> =>
  transformPointDataToNextbase(stripCollectionVirtualFields({ collection, data, nextbase }))

export const stripCollectionVirtualFields = ({
  collection,
  data,
  nextbase,
}: {
  collection: CollectionSlug
  data: Record<string, unknown>
  nextbase: Nextbase
}): Record<string, unknown> =>
  stripVirtualFields(data, getCollectionVirtualFieldNames(nextbase.config, collection))

export const prepareGlobalData = ({
  slug,
  data,
  nextbase,
}: {
  data: Record<string, unknown>
  nextbase: Nextbase
  slug: GlobalSlug
}): Record<string, unknown> =>
  transformPointDataToNextbase(stripGlobalVirtualFields({ slug, data, nextbase }))

export const stripGlobalVirtualFields = ({
  slug,
  data,
  nextbase,
}: {
  data: Record<string, unknown>
  nextbase: Nextbase
  slug: GlobalSlug
}): Record<string, unknown> =>
  stripVirtualFields(data, getGlobalVirtualFieldNames(nextbase.config, slug))

export const printJSON = (value: unknown): void => {
  console.log(
    JSON.stringify(value, (_key, item) => (typeof item === 'bigint' ? item.toString() : item), 2),
  )
}
