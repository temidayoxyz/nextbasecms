import type { CollectionConfig } from 'nextbase'

import { noFilesRequiredSlug, relationToNoFilesRequiredSlug } from '../../shared.js'

export const RelationToNoFilesRequired: CollectionConfig = {
  slug: relationToNoFilesRequiredSlug,
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'uploadField',
      type: 'upload',
      relationTo: noFilesRequiredSlug,
    },
  ],
  versions: false,
}
