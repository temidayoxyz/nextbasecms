import type { CollectionConfig } from 'nextbase'

import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { buildConfig } from 'nextbase'

const Users: CollectionConfig = {
  slug: 'users',
  fields: [],
  versions: false,
}

export default buildConfig({
  collections: [Users],
  db: mongooseAdapter({ url: process.env.DATABASE_URL || '' }),
  editor: lexicalEditor(),
})
