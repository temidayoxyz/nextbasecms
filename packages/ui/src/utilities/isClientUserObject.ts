import type { User } from 'nextbase'

export const isClientUserObject = (user): user is User => {
  return user && typeof user === 'object'
}
