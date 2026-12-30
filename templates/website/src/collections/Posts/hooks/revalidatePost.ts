import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Post } from '../../../payload-types'

const pathForPost = ({ doc }: { doc: Post }) => `/posts/${doc.slug}`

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

  const paths = new Set<string>()
  if (previousDoc?._status === 'published') paths.add(pathForPost({ doc: previousDoc }))
  if (doc._status === 'published') paths.add(pathForPost({ doc }))
  invalidatePostPaths({ paths })
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Post> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    invalidatePostPaths({ paths: new Set([pathForPost({ doc })]) })
  }
  return doc
}
