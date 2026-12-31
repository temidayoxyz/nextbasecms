import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'nextbase'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Post } from '../../../nextbase-types'

import { documentPath, publishedPaths } from '../../../utilities/documentPath'

function invalidatePostPaths({ paths }: { paths: Set<string> }) {
  if (!paths.size) return

  for (const path of paths) revalidatePath(path)
  revalidatePath('/posts')
  revalidatePath('/posts/page/[pageNumber]', 'page')
  revalidateTag('posts-sitemap', 'max')
}

export const revalidatePost: CollectionAfterChangeHook<Post> = ({
  doc,
  previousDoc,
  req: { context },
}) => {
  if (context.disableRevalidate) return doc

  invalidatePostPaths({ paths: publishedPaths({ collection: 'posts', docs: [previousDoc, doc] }) })
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Post> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    const path = documentPath({ collection: 'posts', slug: doc.slug })
    if (path) invalidatePostPaths({ paths: new Set([path]) })
  }
  return doc
}
