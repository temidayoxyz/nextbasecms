import type { CollectionConfig } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    enableListViewSelectAPI: true,
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
}
