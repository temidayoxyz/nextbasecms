import { documentPath } from '@/utilities/documentPath'
import { siteCacheKey } from '@/utilities/siteCache'
import { getServerSideURL } from '@/utilities/getURL'
import { getServerSideSitemap } from 'next-sitemap'
import { getNextbase } from 'nextbase'
import config from '@nextbase-config'
import { unstable_cache } from 'next/cache'

const getPostsSitemap = unstable_cache(
  async () => {
    const nextbase = await getNextbase({ config })
    const SITE_URL = getServerSideURL().replace(/\/+$/, '')

    const results = await nextbase.find({
      collection: 'posts',
      overrideAccess: false,
      draft: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      where: {
        _status: {
          equals: 'published',
        },
      },
      select: {
        slug: true,
        updatedAt: true,
      },
    })

    const dateFallback = new Date().toISOString()

    const sitemap = results.docs.flatMap((doc) => {
      const path = documentPath({ collection: 'posts', slug: doc.slug })
      return path ? [{ loc: SITE_URL + path, lastmod: doc.updatedAt || dateFallback }] : []
    })

    return sitemap
  },
  siteCacheKey({ resource: 'posts-sitemap' }),
  {
    tags: ['posts-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getPostsSitemap()

  return getServerSideSitemap(sitemap)
}
