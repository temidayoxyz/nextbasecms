import { User } from '@/nextbase-types'

export const isAccessingSelf = ({ id, user }: { user?: User; id?: string | number }): boolean => {
  return user ? Boolean(user.id === id) : false
}
