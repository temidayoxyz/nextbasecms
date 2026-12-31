import type { CollectionConfig } from 'nextbase'

export const singularSlug = 'singular'

export const Singular: CollectionConfig = {
  slug: singularSlug,
  fields: [
    {
      type: 'relationship',
      relationTo: 'categories',
      name: 'category',
    },
  ],
  versions: false,
}
