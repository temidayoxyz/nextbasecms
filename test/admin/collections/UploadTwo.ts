import type { CollectionConfig } from 'nextbase'

import { uploadTwoCollectionSlug } from '../slugs.js'

export const UploadTwoCollection: CollectionConfig = {
  slug: uploadTwoCollectionSlug,
  admin: {
    defaultDocumentLayout: 'table',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  upload: true,
  versions: false,
}
