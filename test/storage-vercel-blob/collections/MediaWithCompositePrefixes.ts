import type { CollectionConfig } from 'nextbase'

import { mediaWithCompositePrefixesSlug } from '../shared.js'

export const MediaWithCompositePrefixes: CollectionConfig = {
  slug: mediaWithCompositePrefixesSlug,
  fields: [],
  upload: {
    disableLocalStorage: false,
    filenameCompoundIndex: ['filename', 'prefix'],
  },
  versions: false,
}
