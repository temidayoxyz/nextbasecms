import type { ServerAdapter } from '../../admin/adapters/server.js'
import type { SanitizedConfig } from '../../config/types.js'
import type { CollectionSlug } from '../../index.js'
import type { MaybePromise } from '../../types/index.js'

import { getNextbase } from '../../index.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { refreshOperation } from '../operations/refresh.js'
import { getExistingAuthToken, setAuthCookie } from './cookies.js'

export type RefreshArgs = {
  config: MaybePromise<SanitizedConfig>
  serverAdapter: ServerAdapter
}

/**
 * Refreshes the current user's auth token and rewrites the cookie through the
 * supplied `serverAdapter`, so the function is framework-agnostic; each adapter
 * binds its own.
 */
export async function refresh({
  config,
  serverAdapter,
}: RefreshArgs): Promise<{ message: string; success: boolean }> {
  const nextbase = await getNextbase({ config, cron: true })
  const headers = await serverAdapter.getHeaders()
  const result = await nextbase.auth({ headers })

  if (!result.user) {
    throw new Error('Cannot refresh token: user not authenticated')
  }

  const existingCookie = await getExistingAuthToken({
    cookiePrefix: nextbase.config.cookiePrefix,
    serverAdapter,
  })

  if (!existingCookie) {
    return { message: 'No valid token found to refresh', success: false }
  }

  const collection: CollectionSlug | undefined = result.user.collection
  const collectionConfig = nextbase.collections[collection]

  if (!collectionConfig?.config.auth) {
    throw new Error(`No auth config found for collection: ${collection}`)
  }

  const req = await createNextbaseRequest({ nextbase, user: result.user })

  const refreshResult = await refreshOperation({
    collection: collectionConfig,
    req,
  })

  if (!refreshResult) {
    return { message: 'Token refresh failed', success: false }
  }

  await setAuthCookie({
    authConfig: collectionConfig.config.auth,
    cookiePrefix: nextbase.config.cookiePrefix,
    serverAdapter,
    token: refreshResult.refreshedToken,
  })

  return { message: 'Token refreshed successfully', success: true }
}
