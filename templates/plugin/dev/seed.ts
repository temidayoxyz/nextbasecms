import type { Nextbase } from 'nextbase'

import { devUser } from './helpers/credentials.js'

export const seed = async (nextbase: Nextbase) => {
  const { totalDocs } = await nextbase.count({
    collection: 'users',
    where: {
      email: {
        equals: devUser.email,
      },
    },
    overrideAccess: true,
  })

  if (!totalDocs) {
    await nextbase.create({
      collection: 'users',
      data: devUser,
      overrideAccess: true,
    })
  }
}
