import type { Block } from 'nextbase'

export const ContentBlock: Block = {
  slug: 'content',
  fields: [
    {
      name: 'text',
      type: 'text',
    },
  ],
}
