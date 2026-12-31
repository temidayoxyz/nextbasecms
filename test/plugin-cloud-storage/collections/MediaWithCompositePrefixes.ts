import type { CollectionConfig } from 'nextbase'

export const MediaWithCompositePrefixes: CollectionConfig = {
  slug: 'media-with-composite-prefixes',
  upload: {
    disableLocalStorage: true,
  },
  fields: [],
  versions: false,
}
