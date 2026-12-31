import type { CollectionConfig } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  authorship: false,
}

export const Media: CollectionConfig = {
  slug: 'media',
  fields: [],
  upload: true,
  authorship: false,
}
