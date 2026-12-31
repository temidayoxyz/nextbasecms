import type { CollectionAfterChangeHook } from 'nextbase'

import { revalidateTag } from 'next/cache'

export const revalidateRedirects: CollectionAfterChangeHook = ({ doc, req: { nextbase } }) => {
  nextbase.logger.info(`Revalidating redirects`)

  revalidateTag('redirects', 'max')

  return doc
}
