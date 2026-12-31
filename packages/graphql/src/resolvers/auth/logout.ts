import type { Collection } from 'nextbase'

import { generateExpiredNextbaseCookie, isolateObjectProperty, logoutOperation } from 'nextbase'

import type { Context } from '../types.js'

export function logout(collection: Collection): any {
  async function resolver(_, args, context: Context) {
    const options = {
      allSessions: args.allSessions,
      collection,
      req: isolateObjectProperty(context.req, 'transactionID'),
    }

    const result = await logoutOperation(options)
    const expiredCookie = generateExpiredNextbaseCookie({
      collectionAuthConfig: collection.config.auth,
      config: context.req.nextbase.config,
      cookiePrefix: context.req.nextbase.config.cookiePrefix,
    })
    context.headers['Set-Cookie'] = expiredCookie
    return result
  }

  return resolver
}
