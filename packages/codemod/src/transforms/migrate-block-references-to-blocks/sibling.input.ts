import type { Block, CollectionConfig } from 'nextbase'

const HeroBlock: Block = {
  slug: 'hero',
  fields: [],
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  fields: [
    {
      name: 'layout',
      type: 'blocks',
      blocks: [HeroBlock],
      blockReferences: ['content'],
    },
  ],
}
