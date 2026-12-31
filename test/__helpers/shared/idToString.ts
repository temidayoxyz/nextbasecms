import type { Nextbase } from 'nextbase'

export const idToString = (id: number | string, nextbase: Nextbase): string =>
  `${nextbase.db.defaultIDType === 'number' ? id : `"${id}"`}`
