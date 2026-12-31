import type { CollectionRefreshHook } from 'nextbase'

export const refreshHook: CollectionRefreshHook = ({ user }) => {
  if (user.email === 'dontrefresh@nextbasecms.com') {
    return {
      exp: 1,
      refreshedToken: 'fake',
      user,
    }
  }
}
