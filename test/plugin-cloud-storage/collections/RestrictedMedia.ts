import type { CollectionConfig } from 'nextbase'

export const RestrictedMedia: CollectionConfig = {
  slug: 'restricted-media',
  upload: {
    mimeTypes: ['image/png'],
    disableLocalStorage: true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  versions: false,
}
