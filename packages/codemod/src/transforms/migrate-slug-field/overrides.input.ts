import type { CollectionConfig, TextField } from 'nextbase'

import { slugField } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    slugField({
      overrides: (field) => {
        ;(field.fields[1] as TextField).label = 'Custom'
        return field
      },
    }),
  ],
}
