import type { GlobalAfterChangeHook } from 'nextbase'

import { revalidateTag } from 'next/cache'

export const revalidateFooter: GlobalAfterChangeHook = ({ doc, req: { nextbase } }) => {
  nextbase.logger.info(`Revalidating footer`)

  revalidateTag('global_footer')

  return doc
}
