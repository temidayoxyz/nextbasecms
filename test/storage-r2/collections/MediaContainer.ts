import type { CollectionConfig } from 'nextbase'

import { mediaClientSlug, mediaContainerSlug } from '../shared.js'

export const MediaContainer: CollectionConfig = {
  slug: mediaContainerSlug,
  fields: [
    {
      name: 'files',
      type: 'upload',
      relationTo: mediaClientSlug,
      hasMany: true,
    },
  ],
  versions: false,
}
