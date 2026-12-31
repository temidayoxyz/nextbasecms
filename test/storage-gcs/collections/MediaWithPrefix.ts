import type { CollectionConfig } from 'nextbase'

export const MediaWithPrefix: CollectionConfig = {
  slug: 'media-with-prefix',
  upload: {
    disableLocalStorage: false,
  },
  fields: [],
  versions: false,
}
