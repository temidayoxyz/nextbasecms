import type { ServerAdapter } from '../../admin/adapters/server.js'
import type { SanitizedConfig } from '../../config/types.js'
import type { MaybePromise } from '../../types/index.js'

import { getNextbase } from '../../index.js'
import { createNextbaseRequest } from '../../utilities/createNextbaseRequest.js'
import { logoutOperation } from '../operations/logout.js'
import { clearAuthCookie } from './cookies.js'

export type LogoutArgs = {
  allSessions?: boolean
  config: MaybePromise<SanitizedConfig>
  serverAdapter: ServerAdapter
}

/**
 * Logs the current user out and expires the auth cookie through the supplied
 * `serverAdapter`, so the function is framework-agnostic; each adapter binds its own.
 */
export async function logout({
  allSessions = false,
  config,
  serverAdapter,
}: LogoutArgs): Promise<{ message: string; success: boolean }> {
  const nextbase = await getNextbase({ config, cron: true })
  const headers = await serverAdapter.getHeaders()
  const authResult = await nextbase.auth({ headers })

  if (!authResult.user) {
    return { message: 'User already logged out', success: true }
  }

  const { user } = authResult
  const req = await createNextbaseRequest({ nextbase, user })
  const collection = nextbase.collections[user.collection]

  if (!collection) {
    return { message: 'Collection not found', success: false }
  }

  const logoutResult = await logoutOperation({
    allSessions,
    collection,
    req,
  })

  if (!logoutResult) {
    return { message: 'Logout failed', success: false }
  }

  if (collection.config.auth) {
    await clearAuthCookie({
      authConfig: collection.config.auth,
      cookiePrefix: nextbase.config.cookiePrefix,
      serverAdapter,
    })
  }

  return { message: 'User logged out successfully', success: true }
}
