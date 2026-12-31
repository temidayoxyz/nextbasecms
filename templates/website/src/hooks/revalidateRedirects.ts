import type { NextbaseRequest } from 'nextbase'

import { revalidateTag } from 'next/cache'

export function revalidateRedirects<T>({ doc, req }: { doc: T; req: NextbaseRequest }): T {
  if (!req.context.disableRevalidate) {
    revalidateTag('redirects', 'max')
  }
  return doc
}
