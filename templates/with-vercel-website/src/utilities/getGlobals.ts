import type { Config } from '@/nextbase-types'

import configPromise from '@nextbase-config'
import { type DataFromGlobalSlug, getNextbase } from 'nextbase'
import { unstable_cache } from 'next/cache'

type Global = keyof Config['globals']

async function getGlobal<T extends Global>(slug: T, depth = 0): Promise<DataFromGlobalSlug<T>> {
  const nextbase = await getNextbase({ config: configPromise })

  const global = await nextbase.findGlobal({
    slug,
    depth,
    overrideAccess: true,
  })

  return global
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug
 */
export const getCachedGlobal = <T extends Global>(slug: T, depth = 0) =>
  unstable_cache(async () => getGlobal<T>(slug, depth), [slug], {
    tags: [`global_${slug}`],
  })
