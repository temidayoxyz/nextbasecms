import type { CollectionConfig } from 'nextbase'

export const MediaWithPrefix: CollectionConfig = {
  slug: 'media-with-prefix',
  upload: {
    disableLocalStorage: true,
  },
  fields: [],
  versions: false,
}
