import type { FlattenedField, Where } from 'nextbase'

import type { MongooseAdapter } from '../index.js'

import { parseParams } from './parseParams.js'

export const buildQuery = async ({
  adapter,
  collectionSlug,
  fields,
  globalSlug,
  locale,
  where,
}: {
  adapter: MongooseAdapter
  collectionSlug?: string
  fields: FlattenedField[]
  globalSlug?: string
  locale?: string
  where: Where
}) => {
  const result = await parseParams({
    collectionSlug,
    fields,
    globalSlug,
    locale,
    parentIsLocalized: false,
    nextbase: adapter.nextbase,
    where,
  })

  return result
}
