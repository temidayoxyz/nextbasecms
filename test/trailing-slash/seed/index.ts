import type { Config } from 'nextbase'

import { devUser } from '../../credentials.js'

export const seed: Config['onInit'] = async (nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
  })

  await nextbase.create({
    collection: 'posts',
    data: {
      content: 'This is the content of the first post.',
      title: 'First Post',
    },
  })
}
