import type { Nextbase } from 'nextbase'

import { devUser } from '../credentials.js'

export const _seed = async (_nextbase: Nextbase) => {
  await _nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })
}

export async function seed(_nextbase: Nextbase) {
  return await _seed(_nextbase)
}
