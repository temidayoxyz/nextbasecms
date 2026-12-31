import type { CollectionConfig } from 'nextbase'

export const Posts: CollectionConfig = {
  slug: 'posts',
  hooks: {
    afterOperation: [
      ({ operation: op, result }) => {
        if (op !== 'read' && result) {
          return result
        }

        return result
      },
    ],
  },
  fields: [],
}
