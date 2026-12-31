import type { CollectionConfig } from 'nextbase'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    // Workers can't run sharp, so image cropping and focal points are off
    crop: false,
    focalPoint: false,
  },
}
