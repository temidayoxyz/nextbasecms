import type { Config } from 'nextbase'

import { v4 as uuid } from 'uuid'

import { devUser } from '../credentials.js'
import { apiKeysSlug } from './shared.js'

export const seed: Config['onInit'] = async (nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      custom: 'Hello, world!',
      email: devUser.email,
      password: devUser.password,
      roles: ['admin'],
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: apiKeysSlug,
    data: {
      apiKey: uuid(),
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: apiKeysSlug,
    data: {
      apiKey: uuid(),
    },
    overrideAccess: true,
  })
}
