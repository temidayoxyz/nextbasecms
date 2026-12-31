import type { AccessResult } from '../../config/types.js'
import type { NextbaseRequest, Where } from '../../types/index.js'
import type { Collection } from '../config/types.js'

import { executeAccess } from '../../auth/executeAccess.js'
import { cloneWhere } from '../../database/cloneWhere.js'
import { combineQueries } from '../../database/combineQueries.js'
import { validateQueryPaths } from '../../database/queryValidation/validateQueryPaths.js'
import { sanitizeWhereQuery } from '../../database/sanitizeWhereQuery.js'
import { buildVersionCollectionFields, type CollectionSlug } from '../../index.js'
import { buildAfterOperation } from './utilities/buildAfterOperation.js'
import { buildBeforeOperation } from './utilities/buildBeforeOperation.js'

export type Arguments = {
  collection: Collection
  disableErrors?: boolean
  overrideAccess?: boolean
  req?: NextbaseRequest
  where?: Where
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const countVersionsOperation = async <TSlug extends CollectionSlug>(
  incomingArgs: Arguments,
): Promise<{ totalDocs: number }> => {
  let args = incomingArgs

  // /////////////////////////////////////
  // beforeOperation - Collection
  // /////////////////////////////////////

  args = await buildBeforeOperation({
    args,
    collection: args.collection.config,
    operation: 'countVersions',
    overrideAccess: args.overrideAccess!,
  })

  const {
    collection: { config: collectionConfig },
    disableErrors,
    overrideAccess,
    req,
    where: incomingWhere,
  } = args

  const where = cloneWhere(incomingWhere)

  const { locale, nextbase } = req!

  // /////////////////////////////////////
  // Access
  // /////////////////////////////////////

  let accessResult: AccessResult

  if (!overrideAccess) {
    accessResult = await executeAccess(
      { slug: collectionConfig.slug, disableErrors, req: req! },
      collectionConfig.access.readVersions,
    )

    // If errors are disabled, and access returns false, return empty results
    if (accessResult === false) {
      return {
        totalDocs: 0,
      }
    }
  }

  let result: { totalDocs: number }

  const fullWhere = combineQueries(where!, accessResult!)

  const versionFields = buildVersionCollectionFields(nextbase.config, collectionConfig, true)

  sanitizeWhereQuery({ fields: versionFields, nextbase, where: fullWhere })

  await validateQueryPaths({
    collectionConfig,
    overrideAccess: overrideAccess!,
    req: req!,
    versionFields,
    where: where!,
  })

  result = await nextbase.db.countVersions({
    collection: collectionConfig.slug,
    locale: locale!,
    req,
    where: fullWhere,
  })

  // /////////////////////////////////////
  // afterOperation - Collection
  // /////////////////////////////////////

  result = await buildAfterOperation({
    args,
    collection: collectionConfig,
    operation: 'countVersions',
    overrideAccess,
    result,
  })

  // /////////////////////////////////////
  // Return results
  // /////////////////////////////////////

  return result
}
