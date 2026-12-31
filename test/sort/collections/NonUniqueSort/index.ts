import type { CollectionConfig } from 'nextbase'

export const nonUniqueSortSlug = 'non-unique-sort'

export const NonUniqueSortCollection: CollectionConfig = {
  slug: nonUniqueSortSlug,
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'order',
      type: 'number',
    },
  ],
  versions: false,
}
