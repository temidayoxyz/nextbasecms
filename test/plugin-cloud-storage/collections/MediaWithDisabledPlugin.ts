import type { CollectionConfig } from 'nextbase'

import { mediaWithDisabledPluginSlug } from '../shared.js'

export const MediaWithDisabledPlugin: CollectionConfig = {
  slug: mediaWithDisabledPluginSlug,
  fields: [],
  upload: true,
  versions: false,
}
