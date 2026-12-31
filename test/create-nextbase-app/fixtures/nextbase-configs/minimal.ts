import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [],
  db: mongooseAdapter({ url: process.env.DATABASE_URL || '' }),
  editor: lexicalEditor(),
  secret: process.env.NEXTBASE_SECRET || '',
})
