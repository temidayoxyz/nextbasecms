import type { PayloadRequest } from 'payload'

import { revalidateTag } from 'next/cache'

export function revalidateRedirects<T>({ doc, req }: { doc: T; req: PayloadRequest }): T {
  if (!req.context.disableRevalidate) {
    revalidateTag('redirects', 'max')
  }
  return doc
}
