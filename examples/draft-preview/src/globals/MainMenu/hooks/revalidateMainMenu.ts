import type { GlobalAfterChangeHook } from 'nextbase'

import { revalidateTag } from 'next/cache'

export const revalidateMainMenu: GlobalAfterChangeHook = ({ doc, req, req: { nextbase } }) => {
  nextbase.logger.info(`Revalidating main menu`)

  if (req.context.skipRevalidate) {
    return doc
  }

  revalidateTag('global_main-menu')

  return doc
}
