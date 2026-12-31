import type { CollectionConfig } from 'nextbase'

import { createTagField } from 'nextbase'

import { tagItemsSlug, tagsSlug } from '../../slugs.js'

const TagItems: CollectionConfig = {
  slug: tagItemsSlug,
  admin: {
    useAsTitle: 'title',
    group: 'Hierarchy Collections',
  },
  labels: {
    plural: 'Tag Items',
    singular: 'Tag Item',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'description',
      type: 'textarea',
    },
    createTagField({ relationTo: tagsSlug }),
  ],
  versions: false,
}

export default TagItems
