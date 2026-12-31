import type { AccessArgs } from 'nextbase'

import type { User } from '@/nextbase-types'

type isAuthenticated = (args: AccessArgs<User>) => boolean

export const authenticated: isAuthenticated = ({ req: { user } }) => {
  return Boolean(user)
}
