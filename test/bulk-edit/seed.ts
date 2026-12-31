import type { Nextbase } from 'nextbase'

import { devUser } from '../credentials.js'
import { postsSlug } from './shared.js'

export const seed = async (nextbase: Nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: postsSlug,
    data: {
      title: 'example post',
    },
    overrideAccess: true,
  })
}
