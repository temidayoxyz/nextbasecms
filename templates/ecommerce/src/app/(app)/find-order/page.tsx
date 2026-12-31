import type { Metadata } from 'next'

import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import React from 'react'
import { FindOrderForm } from '@/components/forms/FindOrderForm'
import { getNextbase } from 'nextbase'
import { headers as getHeaders } from 'next/headers.js'
import configPromise from '@nextbase-config'

export default async function FindOrderPage() {
  const headers = await getHeaders()
  const nextbase = await getNextbase({ config: configPromise })
  const { user } = await nextbase.auth({ headers })

  return (
    <div className="container py-16">
      <FindOrderForm initialEmail={user?.email} />
    </div>
  )
}

export const metadata: Metadata = {
  description: 'Find your order using your email and order ID.',
  openGraph: mergeOpenGraph({
    title: 'Find order',
    url: '/find-order',
  }),
  title: 'Find order',
}
