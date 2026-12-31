import type { CollectionAfterChangeHook } from 'nextbase'

import { revalidatePath } from 'next/cache'

import type { Config, Post } from '../../../nextbase-types'

export const revalidatePost: CollectionAfterChangeHook<Post> = ({
  doc,
  previousDoc,
  req: { nextbase, locale },
}) => {
  if (!locale && nextbase.config.localization) {
    locale = nextbase.config.localization.defaultLocale as Config['locale']
  }

  if (doc._status === 'published') {
    const path = `/${locale}/posts/${doc.slug}`

    nextbase.logger.info(`Revalidating post at path: ${path}`)

    revalidatePath(path)
  }

  // If the post was previously published, we need to revalidate the old path
  if (previousDoc._status === 'published' && doc._status !== 'published') {
    const oldPath = `/${locale}/posts/${previousDoc.slug}`

    nextbase.logger.info(`Revalidating old post at path: ${oldPath}`)

    revalidatePath(oldPath)
  }

  return doc
}
