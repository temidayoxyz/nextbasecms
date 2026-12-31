import type { Nextbase } from 'nextbase'

import { devUser } from '../credentials.js'

export const seed = async (nextbase: Nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })
}
