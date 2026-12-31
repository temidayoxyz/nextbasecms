import type { CollectionConfig } from 'nextbase'

import { myAfterOperation } from './myAfterOperation.js'

export const Posts: CollectionConfig = {
  slug: 'posts',
  hooks: {
    afterOperation: [myAfterOperation],
  },
  fields: [],
}
