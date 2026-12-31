import type { CollectionConfig } from 'nextbase'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: true,
  access: {
    read: () => true,
  },
  fields: [],
  versions: false,
}
