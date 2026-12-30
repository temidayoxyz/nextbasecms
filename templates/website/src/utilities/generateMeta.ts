import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { siteName } from './siteName'
import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()

  const source = typeof image === 'object' && image ? image.variants?.og?.url || image.url : null
  return new URL(source || '/nextbase-share.png', serverUrl).href
}

export const generateMeta = async (args: {
  collection?: 'pages' | 'posts'
  doc: Partial<Page> | Partial<Post> | null
}): Promise<Metadata> => {
  const { collection = 'pages', doc } = args
  const slug = doc?.slug
  const path =
    slug && (collection === 'posts' || slug !== 'home')
      ? `${collection === 'posts' ? '/posts' : ''}/${encodeURIComponent(slug)}`
      : '/'
  const url = new URL(path, getServerSideURL()).href

  const ogImage = getImageURL(doc?.meta?.image)

  const title = doc?.meta?.title || (doc?.title ? `${doc.title} | ${siteName}` : siteName)

  return {
    alternates: { canonical: url },
    description: doc?.meta?.description,
    openGraph: mergeOpenGraph({
      description: doc?.meta?.description || '',
      images: ogImage
        ? [
            {
              url: ogImage,
            },
          ]
        : undefined,
      title,
      url,
    }),
    title,
  }
}
