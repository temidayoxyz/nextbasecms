import type { CollectionConfig } from 'nextbase'

export const Points: CollectionConfig = {
  slug: 'points',
  fields: [
    {
      type: 'text',
      name: 'text',
    },
    {
      type: 'point',
      name: 'point',
    },
  ],
  versions: false,
}
