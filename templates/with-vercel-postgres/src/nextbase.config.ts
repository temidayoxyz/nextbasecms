import { vercelPostgresAdapter } from '@nextbasecms/db-vercel-postgres'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'nextbase'
import { fileURLToPath } from 'url'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { vercelBlobStorage } from '@nextbasecms/storage-vercel-blob'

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
  db: vercelPostgresAdapter({
    pool: {
      connectionString: process.env.POSTGRES_URL || '',
    },
  }),
  plugins: [],
  storage: [
    vercelBlobStorage({
      collections: {
        media: true,
      },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
  ],
})
