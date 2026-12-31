import { createNextbaseRequest, getNextbase } from 'nextbase'
import { seed, SiteAlreadyInitialized } from '@/endpoints/seed'
import config from '@nextbase-config'
import { headers } from 'next/headers'

export const maxDuration = 60 // This function can run for a maximum of 60 seconds

export async function POST(): Promise<Response> {
  if (process.env.NODE_ENV === 'production' || process.env.NEXTBASE_ENABLE_SEED !== 'true') {
    return new Response(null, { status: 404 })
  }
  const nextbase = await getNextbase({ config })
  const requestHeaders = await headers()

  // Authenticate by passing request headers
  const { user } = await nextbase.auth({ headers: requestHeaders })

  if (!user) {
    return new Response('Action forbidden.', { status: 403 })
  }

  try {
    // Create a Nextbase request object to pass to the Local API for transactions
    // At this point you should pass in a user, locale, and any other context you need for the Local API
    const nextbaseReq = await createNextbaseRequest({ nextbase, user })

    await seed({ nextbase, req: nextbaseReq })

    return Response.json({ success: true })
  } catch (e) {
    if (e instanceof SiteAlreadyInitialized) {
      return new Response('Sample content requires an empty site.', { status: 409 })
    }
    nextbase.logger.error({ err: e, message: 'Error seeding data' })
    return new Response('Error seeding data.', { status: 500 })
  }
}
