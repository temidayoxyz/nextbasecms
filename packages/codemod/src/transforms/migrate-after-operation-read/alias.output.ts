import type { CollectionConfig } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  hooks: {
    afterOperation: [
      ({ operation: op, result }) => {
        if ((op !== 'find' && op !== 'findByID') && result) {
          return result
        }

        return result
      },
    ],
  },
  fields: [],
}
