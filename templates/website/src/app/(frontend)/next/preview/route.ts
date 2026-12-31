import configPromise from '@nextbase-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getNextbase } from 'nextbase'

export type PreviewSearchParams = {
  path: string
  previewSecret: string
}

export async function GET(req: NextRequest): Promise<Response> {
  const { searchParams, origin } = new URL(req.url)
  const secret = process.env.PREVIEW_SECRET
  if (!secret?.trim() || searchParams.get('previewSecret') !== secret) {
    return new Response(null, { status: 403 })
  }

  const path = searchParams.get('path')
  if (!path) return new Response(null, { status: 404 })

  // Preview links point to a single page slug or a post slug on this site.
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    return new Response(null, { status: 400 })
  }
  const target = URL.parse(path, origin)
  if (!target || target.origin !== origin || target.pathname.startsWith('//')) {
    return new Response(null, { status: 400 })
  }

  const nextbase = await getNextbase({ config: configPromise })
  const draft = await draftMode()
  try {
    const { user } = await nextbase.auth({ headers: req.headers })
    if (!user) {
      draft.disable()
      return new Response(null, { status: 403 })
    }
  } catch (error) {
    draft.disable()
    nextbase.logger.error({ err: error }, 'Error verifying token for live preview')
    return new Response(null, { status: 403 })
  }

  draft.enable()
  redirect(target.pathname + target.search + target.hash)
}
