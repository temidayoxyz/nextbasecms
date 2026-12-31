import type { Nextbase } from 'nextbase'

import { seedDB } from '../__helpers/shared/clearAndSeed/seed.js'
import { devUser } from '../credentials.js'
import {
  chainedRelSlug,
  customIdNumberSlug,
  customIdSlug,
  defaultAccessRelSlug,
  relationSlug,
  slug,
} from './shared.js'

export const seed = async (_nextbase: Nextbase) => {
  await _nextbase.create({
    collection: 'users',
    overrideAccess: true,
    data: {
      email: devUser.email,
      password: devUser.password,
    },
  })

  const rel1 = await _nextbase.create({
    collection: relationSlug,
    overrideAccess: true,
    data: {
      name: 'name',
    },
  })

  const filteredRelation = await _nextbase.create({
    collection: relationSlug,
    overrideAccess: true,
    data: {
      name: 'filtered',
    },
  })

  const defaultAccessRelation = await _nextbase.create({
    collection: defaultAccessRelSlug,
    overrideAccess: true,
    data: {
      name: 'name',
    },
  })

  const chained3 = await _nextbase.create({
    collection: chainedRelSlug,
    overrideAccess: true,
    data: {
      name: 'chain3',
    },
  })

  const chained2 = await _nextbase.create({
    collection: chainedRelSlug,
    overrideAccess: true,
    data: {
      name: 'chain2',
      relation: chained3.id,
    },
  })

  const chained = await _nextbase.create({
    collection: chainedRelSlug,
    overrideAccess: true,
    data: {
      name: 'chain1',
      relation: chained2.id,
    },
  })

  await _nextbase.update({
    id: chained3.id,
    collection: chainedRelSlug,
    overrideAccess: true,
    data: {
      name: 'chain3',
      relation: chained.id,
    },
  })

  const customIdRelation = await _nextbase.create({
    collection: customIdSlug,
    overrideAccess: true,
    data: {
      id: 'custommmm',
      name: 'custom-id',
    },
  })

  const customIdNumberRelation = await _nextbase.create({
    collection: customIdNumberSlug,
    overrideAccess: true,
    data: {
      id: 908234892340,
      name: 'custom-id',
    },
  })

  await _nextbase.create({
    collection: slug,
    overrideAccess: true,
    data: {
      chainedRelation: chained.id,
      customIdNumberRelation: customIdNumberRelation.id,
      customIdRelation: customIdRelation.id,
      defaultAccessRelation: defaultAccessRelation.id,
      filteredRelation: filteredRelation.id,
      maxDepthRelation: rel1.id,
      relationField: rel1.id,
      title: 'with relationship',
    },
  })

  const root = await _nextbase.create({
    collection: 'tree',
    overrideAccess: true,
    data: {
      text: 'root',
    },
  })

  await _nextbase.create({
    collection: 'tree',
    overrideAccess: true,
    data: {
      parent: root.id,
      text: 'sub',
    },
  })
}

export async function clearAndSeedEverything(_nextbase: Nextbase) {
  return await seedDB({
    _nextbase,
    collectionSlugs: _nextbase.config.collections.map((collection) => collection.slug),
    seedFunction: seed,
    snapshotKey: 'relationshipsTest',
  })
}
