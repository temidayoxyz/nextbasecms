import type { CollectionConfig } from 'nextbase'

import { mediaWithAlwaysInsertFieldsSlug } from '../shared.js'

export const MediaWithAlwaysInsertFields: CollectionConfig = {
  slug: mediaWithAlwaysInsertFieldsSlug,
  upload: {
    disableLocalStorage: false,
  },
  fields: [],
  versions: false,
}
