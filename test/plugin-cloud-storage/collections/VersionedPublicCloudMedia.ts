import type { CollectionConfig } from 'nextbase'

import { versionedPublicCloudMediaSlug } from '../shared.js'

export const VersionedPublicCloudMedia: CollectionConfig = {
  slug: versionedPublicCloudMediaSlug,
  access: {
    create: () => true,
    read: () => true,
    update: () => true,
  },
  fields: [],
  upload: {},
  versions: true,
}
