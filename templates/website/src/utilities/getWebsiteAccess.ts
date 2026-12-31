import configPromise from '@nextbase-config'
import { draftMode, headers } from 'next/headers'
import { getNextbase } from 'nextbase'
import { cache } from 'react'

// React scopes this cache to the render request. A preview cookie alone never
// grants access to unpublished content after the editor has signed out.
export const getWebsiteAccess = cache(async () => {
  const { isEnabled } = await draftMode()
  const nextbase = await getNextbase({ config: configPromise })
  const user = isEnabled ? (await nextbase.auth({ headers: await headers() })).user : null
  return {
    nextbase,
    access: { draft: Boolean(user), overrideAccess: false, user } as const,
  }
})
