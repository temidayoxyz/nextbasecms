import type { CollectionConfig } from 'nextbase'

export const Posts = {
  slug: 'posts',
  fields: [],
  versions: false,
} satisfies CollectionConfig

export const Media = {
  slug: 'media',
  fields: [],
  upload: true,
  versions: false,
} satisfies CollectionConfig
