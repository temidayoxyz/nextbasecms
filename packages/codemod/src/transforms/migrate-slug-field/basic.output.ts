import type { CollectionConfig } from 'nextbase'
export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'slug',
      type: 'slug',
      useAsSlug: 'title',
    },
    {
      name: 'requiredSlug',
      type: 'slug',
      useAsSlug: 'requiredTitle',
      required: true,
      unique: false,
      admin: { position: 'main' },
    },
  ],
}
