import type { Config } from 'nextbase'

import { devUser } from '../../credentials.js'

export const seed: Config['onInit'] = async (nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })

  // Seed some sample posts
  await nextbase.create({
    collection: 'posts',
    data: {
      content: 'This is the content of the first post.',
      title: 'First Post',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'posts',
    data: {
      content: 'This is the content of the second post.',
      title: 'Second Post',
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'posts',
    data: {
      content: 'This is the content of the third post.',
      title: 'Third Post',
    },
    overrideAccess: true,
  })
}
