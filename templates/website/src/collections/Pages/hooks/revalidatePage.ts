import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Page } from '../../../payload-types'

const pathForPage = ({ doc }: { doc: Page }) => (doc.slug === 'home' ? '/' : `/${doc.slug}`)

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

  const paths = new Set<string>()
  if (previousDoc?._status === 'published') paths.add(pathForPage({ doc: previousDoc }))
  if (doc._status === 'published') paths.add(pathForPage({ doc }))
  invalidatePagePaths({ paths })
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Page> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    invalidatePagePaths({ paths: new Set([pathForPage({ doc })]) })
  }
  return doc
}
