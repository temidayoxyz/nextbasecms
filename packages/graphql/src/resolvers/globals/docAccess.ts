import type {
  NextbaseRequest,
  SanitizedCollectionPermission,
  SanitizedGlobalConfig,
  SanitizedGlobalPermission,
} from 'nextbase'

import { docAccessOperationGlobal, isolateObjectProperty } from 'nextbase'

import type { Context } from '../types.js'

export type Resolver = (
  _: unknown,
  context: {
    req: NextbaseRequest
  },
) => Promise<SanitizedCollectionPermission | SanitizedGlobalPermission>

export function docAccessResolver(global: SanitizedGlobalConfig): Resolver {
  async function resolver(_, context: Context) {
    return docAccessOperationGlobal({
      globalConfig: global,
      req: isolateObjectProperty(context.req, 'transactionID'),
    })
  }

  return resolver
}
