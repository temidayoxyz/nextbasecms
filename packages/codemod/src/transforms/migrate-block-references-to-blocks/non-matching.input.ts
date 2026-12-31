import type { CollectionConfig } from 'nextbase'

export const Pages: CollectionConfig = {
  slug: 'pages',
  fields: [
    {
      name: 'layout',
      type: 'blocks',
      blocks: ['content'],
    },
  ],
}

const blockReferencesPermissions = {}

const metadata = {
  blockReferences: ['leave-me-alone'],
}
