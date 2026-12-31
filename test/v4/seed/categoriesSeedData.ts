import type { Nextbase } from 'nextbase'

import { hierarchySlug } from '../slugs.js'

export async function seedHierarchy(nextbase: Nextbase) {
  const parent1 = await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Parent 1' },
    overrideAccess: true,
  })
  const parent2 = await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Parent 2' },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Child 1a', parent: parent1.id },
    overrideAccess: true,
  })
  await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Child 1b', parent: parent1.id },
    overrideAccess: true,
  })

  await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Child 2a', parent: parent2.id },
    overrideAccess: true,
  })
  await nextbase.create({
    collection: hierarchySlug,
    data: { name: 'Child 2b', parent: parent2.id },
    overrideAccess: true,
  })
}
