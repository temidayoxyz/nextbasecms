import type { CollectionConfig } from 'nextbase'

export const noTimestampsSlug = 'no-timestamps'

export const NoTimestampsCollection: CollectionConfig = {
  slug: noTimestampsSlug,
  timestamps: false,
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  versions: false,
}
