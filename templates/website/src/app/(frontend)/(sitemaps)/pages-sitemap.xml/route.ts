import { documentPath } from '@/utilities/documentPath'
import { siteCacheKey } from '@/utilities/siteCache'
import { getServerSideURL } from '@/utilities/getURL'
import { getServerSideSitemap } from 'next-sitemap'
import { getNextbase } from 'nextbase'
import config from '@nextbase-config'
import { unstable_cache } from 'next/cache'

const getPagesSitemap = unstable_cache(
  async () => {
    const nextbase = await getNextbase({ config })
    const SITE_URL = getServerSideURL().replace(/\/+$/, '')

    const results = await nextbase.find({
      collection: 'pages',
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

    const defaultSitemap = [
      {
        loc: `${SITE_URL}/search`,
        lastmod: dateFallback,
      },
      {
        loc: `${SITE_URL}/posts`,
        lastmod: dateFallback,
      },
    ]

    const sitemap = results.docs.flatMap((doc) => {
      const path = documentPath({ collection: 'pages', slug: doc.slug })
      return path ? [{ loc: SITE_URL + path, lastmod: doc.updatedAt || dateFallback }] : []
    })

    return [...defaultSitemap, ...sitemap]
  },
  siteCacheKey({ resource: 'pages-sitemap' }),
  {
    tags: ['pages-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getPagesSitemap()

  return getServerSideSitemap(sitemap)
}
