import type { Config } from 'src/nextbase-types'

import configPromise from '@nextbase-config'
import { type DataFromGlobalSlug, getNextbase } from 'nextbase'
import { unstable_cache } from 'next/cache'
import { TypedLocale } from 'nextbase'

type Global = keyof Config['globals']

async function getGlobal<T extends Global>(
  slug: T,
  depth = 0,
  locale: TypedLocale,
): Promise<DataFromGlobalSlug<T>> {
  const nextbase = await getNextbase({ config: configPromise })

  const global = await nextbase.findGlobal({
    slug,
    depth,
    locale,
    overrideAccess: true,
  })

  return global
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug and locale
 */
export const getCachedGlobal = <T extends Global>(slug: T, depth = 0, locale: TypedLocale) =>
  unstable_cache(async () => getGlobal<T>(slug, depth, locale), [slug, locale], {
    tags: [`global_${slug}`],
  })
