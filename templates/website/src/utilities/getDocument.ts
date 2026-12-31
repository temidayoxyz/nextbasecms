import type { Config } from '@/nextbase-types'

import configPromise from '@nextbase-config'
import { getNextbase } from 'nextbase'
import { unstable_cache } from 'next/cache'

type Collection = keyof Config['collections']

async function getDocument(collection: Collection, slug: string, depth = 0) {
  const nextbase = await getNextbase({ config: configPromise })

  const page = await nextbase.find({
    collection,
    depth,
    where: {
      slug: {
        equals: slug,
      },
    },
    overrideAccess: false,
    user: null,
  })

  return page.docs[0]
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug
 */
export const getCachedDocument = (collection: Collection, slug: string) =>
  unstable_cache(async () => getDocument(collection, slug), [collection, slug], {
    tags: [`${collection}_${slug}`],
  })
