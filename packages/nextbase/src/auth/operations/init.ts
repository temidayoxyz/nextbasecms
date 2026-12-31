import type { NextbaseRequest, Where } from '../../types/index.js'

import { appendNonTrashedFilter } from '../../utilities/appendNonTrashedFilter.js'

export const initOperation = async (args: {
  collection: string
  req: NextbaseRequest
}): Promise<boolean> => {
  const { collection: slug, req } = args

  const collectionConfig = req.nextbase.config.collections?.find((c) => c.slug === slug)

  // Exclude trashed documents unless `trash: true`
  const where: Where = appendNonTrashedFilter({
    enableTrash: Boolean(collectionConfig?.trash),
    trash: false,
    where: {},
  })

  const doc = await req.nextbase.db.findOne({
    collection: slug,
    req,
    where,
  })

  return !!doc
}
