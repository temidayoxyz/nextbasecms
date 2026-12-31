import type { CollectionConfig } from 'nextbase'

import { uploads2Slug, uploadsMultiPoly, uploadsSlug } from '../../slugs.js'

const Uploads: CollectionConfig = {
  slug: uploadsMultiPoly,
  fields: [
    {
      name: 'text',
      type: 'text',
    },
    {
      name: 'media',
      type: 'upload',
      hasMany: true,
      relationTo: [uploadsSlug, uploads2Slug],
    },
  ],
  versions: false,
}

export default Uploads
