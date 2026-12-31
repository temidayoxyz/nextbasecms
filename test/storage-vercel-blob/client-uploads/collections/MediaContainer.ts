import type { CollectionConfig } from 'nextbase'

export const MediaContainer: CollectionConfig = {
  slug: 'media-container',
  fields: [
    {
      name: 'files',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
  ],
  versions: false,
}
