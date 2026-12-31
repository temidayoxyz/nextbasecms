import type { SharpCollectionConfig } from '@nextbasecms/transformer-sharp'
import type { CollectionConfig } from 'nextbase'

import { uploadCollectionSlug } from '../slugs.js'

export const UploadCollection: CollectionConfig = {
  slug: uploadCollectionSlug,
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  upload: {
    adminThumbnail: () =>
      'https://raw.githubusercontent.com/nextbasecms/website/refs/heads/main/public/images/universal-truth.jpg',
  },
  versions: false,
}

export const uploadCollectionSharpOptions: SharpCollectionConfig = {
  variants: [
    {
      name: 'thumbnail',
      height: 100,
      width: 100,
    },
  ],
}
