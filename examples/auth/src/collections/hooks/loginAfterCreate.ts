import type { AfterChangeHook } from 'nextbase/dist/collections/config/types'

export const loginAfterCreate: AfterChangeHook = async ({
  doc,
  operation,
  req,
  req: { body = {}, nextbase, res },
}) => {
  if (operation === 'create') {
    const { email, password } = body

    if (email && password) {
      const { token, user } = await nextbase.login({
        collection: 'users',
        data: { email, password },
        req,
        res,
        overrideAccess: true,
      })

      return {
        ...doc,
        token,
        user,
      }
    }
  }

  return doc
}
