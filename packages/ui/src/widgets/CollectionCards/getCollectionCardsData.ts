import type { NextbaseRequest, SanitizedPermissions, User } from 'nextbase'

import { getAccessResults } from 'nextbase'

import type { NavGroupType } from '../../utilities/groupNavItems.js'

import { getGlobalData } from '../../utilities/getGlobalData.js'
import { getNavGroups } from '../../utilities/getNavGroups.js'
import { getVisibleEntities } from '../../utilities/getVisibleEntities.js'

export type GlobalLockData = {
  data: {
    _isLocked: boolean
    _lastEditedAt: string
    _userEditing: number | string | User
  }
  lockDuration?: number
  slug: string
}

export type CollectionCardsData = {
  adminRoute: string
  globalData: GlobalLockData[]
  navGroups: NavGroupType[]
  permissions: SanitizedPermissions
  userId: number | string
}

export async function getCollectionCardsData(req: NextbaseRequest): Promise<CollectionCardsData> {
  const { nextbase, user } = req
  const { admin: adminRoute } = nextbase.config.routes

  const permissions = await getAccessResults({ req })
  const visibleEntities = getVisibleEntities({ req })
  const globalData = await getGlobalData(req)
  const navGroups = getNavGroups(permissions, visibleEntities, nextbase.config, req.i18n)

  return {
    adminRoute,
    globalData,
    navGroups,
    permissions,
    userId: user?.id,
  }
}
