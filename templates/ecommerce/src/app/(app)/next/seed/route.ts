import { createNextbaseRequest, getNextbase } from 'nextbase'
import { seed, StoreAlreadyInitialized } from '@/endpoints/seed'
import config from '@nextbase-config'
import { headers } from 'next/headers'

import { checkRole } from '@/access/utilities'

export const maxDuration = 300 // This function can run for a maximum of 300 seconds

export async function POST(): Promise<Response> {
  if (process.env.NODE_ENV === 'production' || process.env.NEXTBASE_ENABLE_SEED !== 'true') {
    return new Response(null, { status: 404 })
  }
  const nextbase = await getNextbase({ config })
  const requestHeaders = await headers()

  // Authenticate by passing request headers
  const { user } = await nextbase.auth({ headers: requestHeaders })

  if (!user || !checkRole(['admin'], user)) {
    return new Response('Action forbidden.', { status: 403 })
  }

  try {
    // Create a Nextbase request object to pass to the Local API for transactions
    // At this point you should pass in a user, locale, and any other context you need for the Local API
    const nextbaseReq = await createNextbaseRequest({ nextbase, user })

    await seed({ nextbase, req: nextbaseReq })

    return Response.json({ success: true })
  } catch (e) {
    if (e instanceof StoreAlreadyInitialized) return new Response(null, { status: 409 })
    nextbase.logger.error({ err: e, message: 'Error seeding data' })
    return new Response('Error seeding data.', { status: 500 })
  }
}
