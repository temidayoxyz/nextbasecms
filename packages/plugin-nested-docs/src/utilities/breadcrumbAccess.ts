import type { NextbaseRequest } from 'nextbase'

import { isolateObjectProperty } from 'nextbase'

type Args = { overrideAccess?: boolean; req: NextbaseRequest }

export const canOverrideBreadcrumbAccess = ({ overrideAccess, req }: Args): boolean =>
  overrideAccess === true && req.context.nestedDocsEnforceReadAccess !== true

// Maintenance writes may bypass write access. Retain the initiating read mode
// for their breadcrumb hooks without changing the outer request's context.
export const getRefreshRequest = ({ overrideAccess, req }: Args): NextbaseRequest => {
  if (canOverrideBreadcrumbAccess({ overrideAccess, req })) {
    return req
  }
  const refreshReq = isolateObjectProperty(req, 'context')
  refreshReq.context = { ...req.context, nestedDocsEnforceReadAccess: true }
  return refreshReq
}
