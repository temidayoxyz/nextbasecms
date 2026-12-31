import type { CollectionConfig } from 'nextbase'

export const CustomID: CollectionConfig = {
  slug: 'custom-ids',
  fields: [
    {
      name: 'id',
      type: 'number',
    },
    {
      name: 'text',
      type: 'text',
    },
  ],
  versions: false,
}
