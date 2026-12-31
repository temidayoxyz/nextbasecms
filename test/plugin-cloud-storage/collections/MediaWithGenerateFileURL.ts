import type { CollectionConfig } from 'nextbase'

export const MediaWithGenerateFileURL: CollectionConfig = {
  slug: 'media-with-generate-file-url',
  upload: {
    disableLocalStorage: true,
  },
  fields: [],
  versions: false,
}
