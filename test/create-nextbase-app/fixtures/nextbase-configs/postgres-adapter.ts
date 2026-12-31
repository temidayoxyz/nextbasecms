import { postgresAdapter } from '@nextbasecms/db-postgres'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [],
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL,
    },
  }),
  editor: lexicalEditor(),
})
