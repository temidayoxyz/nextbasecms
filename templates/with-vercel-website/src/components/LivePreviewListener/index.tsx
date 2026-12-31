'use client'
import { getClientSideURL } from '@/utilities/getURL'
import { RefreshRouteOnSave as NextbaseLivePreview } from '@nextbasecms/live-preview-react'
import { useRouter } from 'next/navigation'
import React from 'react'

export const LivePreviewListener: React.FC = () => {
  const router = useRouter()
  return <NextbaseLivePreview refresh={router.refresh} serverURL={getClientSideURL()} />
}
