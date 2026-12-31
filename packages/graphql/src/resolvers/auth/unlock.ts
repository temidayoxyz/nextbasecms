import type { Collection } from 'nextbase'

import { isolateObjectProperty, unlockOperation } from 'nextbase'

import type { Context } from '../types.js'

export function unlock(collection: Collection) {
  async function resolver(_, args, context: Context) {
    const options = {
      collection,
      data: { email: args.email, username: args.username },
      req: isolateObjectProperty(context.req, 'transactionID'),
    }

    const result = await unlockOperation(options)
    return result
  }

  return resolver
}
