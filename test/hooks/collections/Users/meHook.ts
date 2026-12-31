import type { MeHook } from 'node_modules/nextbase/src/collections/config/types.js'

export const meHook: MeHook = ({ user }) => {
  if (user.email === 'dontrefresh@nextbasecms.com') {
    return {
      exp: 10000,
      user,
    }
  }
}
