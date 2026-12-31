import type { CollectionConfig } from 'nextbase'

export const postsSlug = 'posts'

export const Posts: CollectionConfig = {
  slug: postsSlug,
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      admin: {
        components: {
          Field: '/components/TitleField.js#TitleField',
        },
      },
    },
  ],
}
