import type {
  Collection,
  NextbaseRequest,
  SanitizedCollectionPermission,
  SanitizedGlobalPermission,
} from 'nextbase'

import { docAccessOperation, isolateObjectProperty } from 'nextbase'

import type { Context } from '../types.js'

export type Resolver = (
  _: unknown,
  args: {
    id: number | string
  },
  context: {
    req: NextbaseRequest
  },
) => Promise<SanitizedCollectionPermission | SanitizedGlobalPermission>

export function docAccessResolver(collection: Collection): Resolver {
  async function resolver(_, args, context: Context) {
    return docAccessOperation({
      id: args.id,
      collection,
      req: isolateObjectProperty(context.req, 'transactionID'),
    })
  }

  return resolver
}
