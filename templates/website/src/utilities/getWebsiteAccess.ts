import configPromise from '@payload-config'
import { draftMode, headers } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'

// React scopes this cache to the render request. A preview cookie alone never
// grants access to unpublished content after the editor has signed out.
export const getWebsiteAccess = cache(async () => {
  const { isEnabled } = await draftMode()
  const payload = await getPayload({ config: configPromise })
  const user = isEnabled ? (await payload.auth({ headers: await headers() })).user : null
  return {
    payload,
    access: { draft: Boolean(user), overrideAccess: false, user } as const,
  }
})
