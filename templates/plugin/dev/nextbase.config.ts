import { mongooseAdapter } from '@nextbasecms/db-mongodb'
import { lexicalEditor } from '@nextbasecms/richtext-lexical'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import path from 'path'
import { buildConfig } from 'nextbase'
import { myPlugin } from 'plugin-package-name-placeholder'
import { fileURLToPath } from 'url'

import { testEmailAdapter } from './helpers/testEmailAdapter.js'
import { seed } from './seed.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

if (!process.env.ROOT_DIR) {
  process.env.ROOT_DIR = dirname
}

const buildConfigWithMemoryDB = async () => {
  if (process.env.NODE_ENV === 'test') {
    const memoryDB = await MongoMemoryReplSet.create({
      replSet: {
        count: 3,
        dbName: 'nextbasememory',
      },
    })

    process.env.DATABASE_URL = `${memoryDB.getUri()}&retryWrites=true`
  }

  return buildConfig({
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [
      {
        slug: 'posts',
        fields: [],
      },
      {
        slug: 'media',
        fields: [],
        upload: {
          staticDir: path.resolve(dirname, 'media'),
        },
      },
    ],
    db: mongooseAdapter({
      ensureIndexes: true,
      url: process.env.DATABASE_URL || '',
    }),
    editor: lexicalEditor(),
    email: testEmailAdapter,
    onInit: async (nextbase) => {
      await seed(nextbase)
    },
    plugins: [
      myPlugin({
        collections: {
          posts: true,
        },
      }),
    ],
    secret: process.env.NEXTBASE_SECRET || 'test-secret_key',
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
    upload: {
      transformers: [sharpTransformer()],
    },
  })
}

export default buildConfigWithMemoryDB()
