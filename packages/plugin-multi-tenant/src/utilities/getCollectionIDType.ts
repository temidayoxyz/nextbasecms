import type { CollectionSlug, Nextbase } from 'nextbase'

type Args = {
  collectionSlug: CollectionSlug
  nextbase: Nextbase
}
export const getCollectionIDType = ({ collectionSlug, nextbase }: Args): 'number' | 'text' => {
  return nextbase.collections[collectionSlug]?.customIDType ?? nextbase.db.defaultIDType
}
