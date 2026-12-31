import type { CollectionConfig } from 'nextbase'

import { slugField } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    slugField(),
    slugField({
      name: 'requiredSlug',
      useAsSlug: 'requiredTitle',
      required: true,
      checkboxName: 'generateRequiredSlug',
      disableUnique: true,
      position: 'main',
    }),
  ],
}
