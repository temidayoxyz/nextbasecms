import { fileURLToPath } from 'node:url'
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
import { nextbaseCloudPlugin } from '@nextbasecms/nextbase-cloud'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'
import dotenv from 'dotenv'
import path from 'path'

import { storageMediaSharpOptions } from '../__helpers/shared/storageMediaSharpOptions.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { Documents } from './collections/Documents.js'
import { Media } from './collections/Media.js'
import { Users } from './collections/Users.js'

// NOTE: may need to create .env file for testing
dotenv.config({
  path: path.resolve(process.cwd(), './test/plugin-cloud/.env'),
})

export default buildConfigWithDefaults({
  suite: 'nextbase-cloud',
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [Documents, Media, Users],
    plugins: [nextbaseCloudPlugin()],
    serverURL: process.env.NEXTBASE_PUBLIC_SERVER_URL,
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
    upload: {
      transformers: [
        sharpTransformer({
          collections: {
            media: { variants: storageMediaSharpOptions.variants },
          },
        }),
      ],
      useTempFiles: true,
    },
  },
  seed: async (nextbase) => {
    await nextbase.create({
      collection: 'users',
      data: {
        email: devUser.email,
        password: devUser.password,
      },
      overrideAccess: true,
    })
  },
})
