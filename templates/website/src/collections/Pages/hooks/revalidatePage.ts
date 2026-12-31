import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'nextbase'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Page } from '../../../nextbase-types'

import { documentPath, publishedPaths } from '../../../utilities/documentPath'

function invalidatePagePaths({ paths }: { paths: Set<string> }) {
  if (!paths.size) return

  for (const path of paths) revalidatePath(path)
  revalidateTag('pages-sitemap', 'max')
}

export const revalidatePage: CollectionAfterChangeHook<Page> = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context.disableRevalidate) return doc

  invalidatePagePaths({ paths: publishedPaths({ collection: 'pages', docs: [previousDoc, doc] }) })
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Page> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    const path = documentPath({ collection: 'pages', slug: doc.slug })
    if (path) invalidatePagePaths({ paths: new Set([path]) })
  }
  return doc
}
