import type { Nextbase, SanitizedCollectionConfig, SanitizedGlobalConfig } from 'nextbase'

import { hasScheduledPublishEnabled } from 'nextbase/shared'

import { buildUpcomingScheduleWhere } from '../elements/PublishButton/ScheduleDrawer/buildUpcomingScheduleWhere.js'
import { sanitizeID } from './sanitizeID.js'

type Args = {
  collectionConfig?: SanitizedCollectionConfig
  globalConfig?: SanitizedGlobalConfig
  hasPublishPermission?: boolean
  id?: number | string
  nextbase: Nextbase
}

export const getHasScheduledPublish = async ({
  id: idArg,
  collectionConfig,
  globalConfig,
  hasPublishPermission,
  nextbase,
}: Args): Promise<boolean> => {
  const entityConfig = collectionConfig || globalConfig
  const id = sanitizeID(idArg)
  const collectionSlug = collectionConfig?.slug
  const globalSlug = globalConfig?.slug

  const canSchedulePublish = Boolean(
    hasScheduledPublishEnabled(entityConfig) &&
    hasPublishPermission &&
    (globalSlug || (collectionSlug && id)),
  )

  if (!canSchedulePublish) {
    return false
  }

  try {
    const { totalDocs } = await nextbase.db.count({
      collection: 'nextbase-jobs',
      where: buildUpcomingScheduleWhere({ id, collectionSlug, globalSlug }),
    })

    return totalDocs > 0
  } catch {
    return false
  }
}
