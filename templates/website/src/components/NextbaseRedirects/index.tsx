import type React from 'react'

import { getCachedRedirects } from '@/utilities/getRedirects'
import configPromise from '@nextbase-config'
import { notFound, redirect } from 'next/navigation'
import { getNextbase } from 'nextbase'

interface Props {
  disableNotFound?: boolean
  url: string
}

export const NextbaseRedirects: React.FC<Props> = async ({ disableNotFound, url }) => {
  const redirects = await getCachedRedirects()()
  const target = redirects.find((entry) => entry.from === url)?.to

  if (target?.url && target.type !== 'reference' && target.url !== url) {
    redirect(target.url)
  }

  const reference = target?.reference
  if (reference && target?.type !== 'custom' && reference.value != null) {
    const { relationTo: collection, value } = reference
    const doc =
      typeof value === 'object'
        ? value
        : await (await getNextbase({ config: configPromise })).findByID({
            collection,
            id: value,
            depth: 0,
            disableErrors: true,
            overrideAccess: false,
            select: { slug: true },
            user: null,
          })

    if (doc?.slug) {
      const prefix = collection === 'posts' ? '/posts' : ''
      const slug = collection === 'pages' && doc.slug === 'home' ? '' : doc.slug
      if (`${prefix}/${slug}` !== url) redirect(`${prefix}/${encodeURIComponent(slug)}`)
    }
  }

  if (disableNotFound) return null
  notFound()
}
