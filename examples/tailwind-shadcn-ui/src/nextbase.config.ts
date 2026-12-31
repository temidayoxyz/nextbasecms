import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'nextbase/config'
import { fileURLToPath } from 'url'

import { Posts } from './collections/Posts'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
  },
  collections: [Users, Posts],
  editor: lexicalEditor({}),
  secret: process.env.NEXTBASE_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'nextbase-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
})
