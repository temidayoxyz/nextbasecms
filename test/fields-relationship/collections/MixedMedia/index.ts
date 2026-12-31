import type { CollectionConfig } from 'nextbase'

import {
  mixedMediaCollectionSlug,
  podcastCollectionSlug,
  videoCollectionSlug,
} from '../../slugs.js'

export const MixedMedia: CollectionConfig = {
  slug: mixedMediaCollectionSlug,
  fields: [
    {
      type: 'relationship',
      name: 'relatedMedia',
      relationTo: [videoCollectionSlug, podcastCollectionSlug],
      hasMany: true,
    },
  ],
  versions: false,
}
