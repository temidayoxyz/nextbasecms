import { siteCacheKey } from './siteCache'
import configPromise from '@nextbase-config'
import { getNextbase } from 'nextbase'
import { unstable_cache } from 'next/cache'

export async function getRedirects(depth = 1) {
  const nextbase = await getNextbase({ config: configPromise })

  const { docs: redirects } = await nextbase.find({
    collection: 'redirects',
    depth,
    limit: 0,
    pagination: false,
    overrideAccess: false,
    user: null,
  })

  return redirects
}

/**
 * Returns a unstable_cache function mapped with the cache tag for 'redirects'.
 *
 * Cache all redirects together to avoid multiple fetches.
 */
export const getCachedRedirects = () =>
  unstable_cache(async () => getRedirects(0), siteCacheKey({ resource: 'redirects', depth: 0 }), {
    tags: ['redirects'],
  })
