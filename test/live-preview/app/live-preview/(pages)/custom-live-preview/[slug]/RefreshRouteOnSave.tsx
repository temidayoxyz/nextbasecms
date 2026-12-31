'use client'

import { RefreshRouteOnSave as NextbaseLivePreview } from '@nextbasecms/live-preview-react'
import { useRouter } from 'next/navigation.js'
import React from 'react'

import { NEXTBASE_SERVER_URL } from '../../../_api/serverURL.js'

export const RefreshRouteOnSave: React.FC = () => {
  const router = useRouter()
  return <NextbaseLivePreview refresh={() => router.refresh()} serverURL={NEXTBASE_SERVER_URL} />
}
