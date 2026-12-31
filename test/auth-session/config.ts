import type { CollectionConfig } from 'nextbase'

import { fileURLToPath } from 'node:url'
import path from 'path'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import {
  AUTH_SESSION_TEST_ADMIN_ROUTES,
  authSessionStrategyName,
  authSessionUsersSlug,
} from './shared.js'
import {
  authenticateTestOAuthSession,
  authSessionTestEndpoints,
  exposeTestOAuthSessionExpiration,
  revokeTestOAuthSessionAfterLogout,
  rotateTestOAuthSession,
  testOAuthSessionStore,
} from './testOAuthProvider.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const authSessionUsers: CollectionConfig = {
  slug: authSessionUsersSlug,
  admin: {
    useAsTitle: 'name',
  },
  auth: {
    disableLocalStrategy: true,
    removeTokenFromResponses: true,
    strategies: [
      {
        name: authSessionStrategyName,
        authenticate: authenticateTestOAuthSession,
      },
    ],
    useSessions: false,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
  ],
  hooks: {
    afterLogout: [revokeTestOAuthSessionAfterLogout],
    me: [exposeTestOAuthSessionExpiration],
    refresh: [rotateTestOAuthSession],
  },
}

export default buildConfigWithDefaults({
  suite: 'auth-session',
  config: {
    admin: {
      autoRefresh: false,
      components: {
        beforeLogin: ['./TestOAuthLogin/index.js#TestOAuthLogin'],
        providers: ['@nextbasecms/ui#AuthSessionDebug'],
      },
      importMap: {
        baseDir: path.resolve(dirname),
      },
      routes: AUTH_SESSION_TEST_ADMIN_ROUTES,
      user: authSessionUsersSlug,
    },
    collections: [authSessionUsers],
    endpoints: authSessionTestEndpoints,
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
  },
  seed: async (nextbase) => {
    const existingUsers = await nextbase.find({
      collection: authSessionUsersSlug,
      limit: 1,
      overrideAccess: true,
    })

    if (existingUsers.docs.length === 0) {
      await nextbase.create({
        collection: authSessionUsersSlug,
        data: {
          name: 'Session Test User',
        },
        overrideAccess: true,
      })
    }

    testOAuthSessionStore.resetToRealTime()
  },
  disableAutoLogin: true,
})
