import type { PreviewSearchParams } from '@/app/(frontend)/next/preview/route'
import type { NextbaseRequest } from 'nextbase'

import { documentPath } from './documentPath'

type Props = {
  collection: 'pages' | 'posts'
  slug?: unknown
  req: NextbaseRequest
}

export const generatePreviewPath = ({ collection, slug }: Props) => {
  const path = documentPath({ collection, slug })
  const previewSecret = process.env.PREVIEW_SECRET
  if (!path || !previewSecret?.trim()) return null

  const encodedParams = new URLSearchParams({ path, previewSecret } satisfies PreviewSearchParams)
  return `/next/preview?${encodedParams.toString()}`
}
