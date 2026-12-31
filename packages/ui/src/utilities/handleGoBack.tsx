import type { RouterAdapterRouter } from 'nextbase'

import { formatAdminURL } from 'nextbase/shared'

type GoBackProps = {
  adminRoute: string
  collectionSlug: string
  router: RouterAdapterRouter
  serverURL?: string
}

export const handleGoBack = ({ adminRoute, collectionSlug, router, serverURL }: GoBackProps) => {
  const redirectRoute = formatAdminURL({
    adminRoute,
    path: collectionSlug ? `/collections/${collectionSlug}` : '/',
  })
  router.push(redirectRoute)
}
