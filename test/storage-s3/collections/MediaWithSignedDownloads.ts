import type { CollectionConfig } from 'nextbase'

import { mediaWithSignedDownloadsSlug } from '../shared.js'

export const MediaWithSignedDownloads: CollectionConfig = {
  slug: mediaWithSignedDownloadsSlug,
  upload: true,
  fields: [],
  versions: false,
}
