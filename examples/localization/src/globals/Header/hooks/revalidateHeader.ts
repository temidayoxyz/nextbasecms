import type { GlobalAfterChangeHook } from 'nextbase'

import { revalidateTag } from 'next/cache'

export const revalidateHeader: GlobalAfterChangeHook = ({ doc, req: { nextbase } }) => {
  nextbase.logger.info(`Revalidating header`)

  revalidateTag('global_header')

  return doc
}
