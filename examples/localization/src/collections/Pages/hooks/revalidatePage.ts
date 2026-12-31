import type { CollectionAfterChangeHook } from 'nextbase'

import { revalidatePath } from 'next/cache'

import type { Config, Page } from '../../../nextbase-types'

export const revalidatePage: CollectionAfterChangeHook<Page> = ({
  doc,
  previousDoc,
  req: { nextbase, locale },
}) => {
  if (!locale && nextbase.config.localization) {
    locale = nextbase.config.localization.defaultLocale as Config['locale']
  }

  if (doc._status === 'published') {
    const path = doc.slug === 'home' ? `/${locale}` : `/${locale}/${doc.slug}`

    nextbase.logger.info(`Revalidating page at path: ${path}`)

    revalidatePath(path)
  }

  // If the page was previously published, we need to revalidate the old path
  if (previousDoc?._status === 'published' && doc._status !== 'published') {
    const oldPath = previousDoc.slug === 'home' ? `/${locale}` : `/${locale}/${previousDoc.slug}`

    nextbase.logger.info(`Revalidating old page at path: ${oldPath}`)

    revalidatePath(oldPath)
  }

  return doc
}
