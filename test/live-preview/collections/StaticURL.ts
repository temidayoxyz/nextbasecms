import type { CollectionConfig } from 'nextbase'

export const StaticURLCollection: CollectionConfig = {
  slug: 'static-url',
  admin: {
    livePreview: {
      url: '/live-preview/static',
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  versions: false,
}
