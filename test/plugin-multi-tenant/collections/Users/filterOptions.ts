import type { FilterOptions } from 'nextbase'

import { getTenantFromCookie } from '@nextbasecms/plugin-multi-tenant/utilities'

export const userFilterOptions: FilterOptions = ({ req }) => {
  const selectedTenant = getTenantFromCookie(req.headers, req.nextbase.db.defaultIDType)
  if (!selectedTenant) {
    return false
  }

  return {
    'tenants.tenant': {
      equals: selectedTenant,
    },
  }
}
