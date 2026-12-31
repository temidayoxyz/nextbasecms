import type { CollectionConfig } from 'nextbase'

export const MediaWithCustomURL: CollectionConfig = {
  slug: 'media-with-custom-url',
  upload: {
    disableLocalStorage: true,
  },
  fields: [],
  versions: false,
}
