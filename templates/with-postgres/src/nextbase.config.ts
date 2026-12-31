import { postgresAdapter } from '@nextbasecms/db-postgres'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'
import path from 'path'
import { buildConfig } from 'nextbase'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { Media } from './collections/Media'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media],
  editor: lexicalEditor(),
  secret: process.env.NEXTBASE_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'nextbase-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  plugins: [],
  upload: {
    transformers: [sharpTransformer()],
  },
})
