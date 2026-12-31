import type { CollectionSlug, Nextbase } from '../index.js'

import { isNumber } from './isNumber.js'

type ParseDocumentIDArgs = {
  collectionSlug: CollectionSlug
  id?: number | string
  nextbase: Nextbase
}

export function parseDocumentID(
  args: { id: number | string } & ParseDocumentIDArgs,
): number | string
export function parseDocumentID(args: ParseDocumentIDArgs): number | string | undefined
export function parseDocumentID({ id, collectionSlug, nextbase }: ParseDocumentIDArgs) {
  if (id === undefined) {
    return undefined
  }

  const idType = nextbase.collections[collectionSlug]?.customIDType ?? nextbase.db.defaultIDType

  if (idType === 'number') {
    return isNumber(id) ? parseFloat(String(id)) : id
  }

  return String(id)
}
