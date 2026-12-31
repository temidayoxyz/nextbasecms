import type { Access } from 'nextbase'

export const loggedIn: Access = ({ req: { user } }) => {
  return Boolean(user)
}
