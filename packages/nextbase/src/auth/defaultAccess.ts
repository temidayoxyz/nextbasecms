import type { NextbaseRequest } from '../types/index.js'

export const defaultAccess = ({ req: { nextbase, user } }: { req: NextbaseRequest }): boolean =>
  Boolean(user) && user!.collection === nextbase.config.admin.user
