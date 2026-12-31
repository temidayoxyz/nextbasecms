import type { Nextbase } from 'nextbase'

import { seedDB } from '../__helpers/shared/clearAndSeed/seed.js'
import { devUser } from '../credentials.js'

export const seed = async (_nextbase: Nextbase) => {
  await _nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })
}

export async function clearAndSeedEverything(_nextbase: Nextbase) {
  return await seedDB({
    _nextbase,
    collectionSlugs: [
      ..._nextbase.config.collections.map((collection) => collection.slug),
      'nextbase-jobs',
    ],
    seedFunction: seed,
    snapshotKey: 'queuesTest',
  })
}
