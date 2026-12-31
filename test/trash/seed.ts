import type { Nextbase } from 'nextbase'

import { devUser, regularUser } from '../credentials.js'

export const seed = async (nextbase: Nextbase) => {
  await nextbase.create({
    collection: 'users',
    depth: 0,
    select: {},
    data: {
      email: devUser.email,
      password: devUser.password,
      name: 'Admin',
      roles: ['is_admin', 'is_user'],
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'users',
    depth: 0,
    select: {},
    data: {
      email: regularUser.email,
      password: regularUser.password,
      name: 'Dev',
      roles: ['is_user'],
    },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: 'pages',
    depth: 0,
    select: {},
    data: {
      title: 'Page',
    },
    overrideAccess: true,
  })
}
