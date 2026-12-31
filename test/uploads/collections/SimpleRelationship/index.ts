import type { CollectionConfig } from 'nextbase'

export const SimpleRelationshipCollection: CollectionConfig = {
  slug: 'simple-relationship',
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      type: 'text',
      name: 'title',
    },
  ],
  versions: false,
}
