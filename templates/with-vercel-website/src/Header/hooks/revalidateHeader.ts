import type { GlobalAfterChangeHook } from 'nextbase'

import { revalidateTag } from 'next/cache'

export const revalidateHeader: GlobalAfterChangeHook = ({ doc, req: { nextbase, context } }) => {
  if (!context.disableRevalidate) {
    nextbase.logger.info(`Revalidating header`)

    revalidateTag('global_header', 'max')
  }

  return doc
}
