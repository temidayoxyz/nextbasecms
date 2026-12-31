import type { Endpoint, OptionObject } from 'nextbase'

import { APIError } from 'nextbase'

import type { MultiTenantPluginConfig } from '../types.js'

import { getTenantOptions } from '../utilities/getTenantOptions.js'

export type GetTenantOptionsResponse = {
  hasAccessToAllTenants: boolean
  tenantOptions: OptionObject[]
}

export const getTenantOptionsEndpoint = ({
  tenantsArrayFieldName,
  tenantsArrayTenantFieldName,
  tenantsCollectionSlug,
  useAsTitle,
  userHasAccessToAllTenants,
}: {
  tenantsArrayFieldName: string
  tenantsArrayTenantFieldName: string
  tenantsCollectionSlug: string
  useAsTitle: string
  userHasAccessToAllTenants: Required<MultiTenantPluginConfig>['userHasAccessToAllTenants']
}): Endpoint => ({
  handler: async (req) => {
    const { nextbase, user } = req

    if (!user) {
      throw new APIError('Unauthorized', 401)
    }

    const hasAccessToAllTenants = userHasAccessToAllTenants(user)
    const tenantOptions = await getTenantOptions({
      hasAccessToAllTenants,
      nextbase,
      tenantsArrayFieldName,
      tenantsArrayTenantFieldName,
      tenantsCollectionSlug,
      useAsTitle,
      user,
    })

    const result: GetTenantOptionsResponse = { hasAccessToAllTenants, tenantOptions }

    return new Response(JSON.stringify(result))
  },
  method: 'get',
  path: '/populate-tenant-options',
})
