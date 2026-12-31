import type { Access } from '../config/types.js'

export const defaultUnlockAccess: Access = ({ req: { nextbase, user } }) => {
  if (!user) {
    return false
  }

  return user.collection === nextbase.config.admin.user
}
