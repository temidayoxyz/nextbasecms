import type { CollectionConfig } from 'nextbase'

import { getNextbase } from 'nextbase'

export const mediaSlug = 'media'

export const MediaCollection: CollectionConfig = {
  slug: mediaSlug,
  access: {
    create: () => true,
    read: () => true,
  },
  fields: [],
  upload: true,
  versions: false,
}
