import type { CollectionAfterLoginHook } from 'nextbase'

export const afterLoginHook: CollectionAfterLoginHook = async ({ req, user }) => {
  return req.nextbase.update({
    id: user.id,
    collection: 'hooks-users',
    data: {
      afterLoginHook: true,
    },
    req,
    overrideAccess: true,
  })
}
