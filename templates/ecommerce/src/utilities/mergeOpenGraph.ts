import { getServerSideURL } from './getURL'
import type { Metadata } from 'next'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: 'An open-source website built with Nextbase CMS and Next.js.',
  images: [
    {
      url: `${getServerSideURL()}/nextbase-share.png`,
    },
  ],
  siteName: 'Nextbase CMS',
  title: 'Nextbase CMS',
}

export const mergeOpenGraph = (og?: Partial<Metadata['openGraph']>): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
