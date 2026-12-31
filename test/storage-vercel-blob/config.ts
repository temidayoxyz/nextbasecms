import { vercelBlobStorage } from '@nextbasecms/storage-vercel-blob'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import path from 'path'

import { proveSourceHashTransformer } from '../__helpers/shared/proveSourceHashTransformer.js'
import { storageMediaSharpOptions } from '../__helpers/shared/storageMediaSharpOptions.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { Media } from './collections/Media.js'
import { MediaWithAlwaysInsertFields } from './collections/MediaWithAlwaysInsertFields.js'
import { MediaWithDirectAccess } from './collections/MediaWithDirectAccess.js'
import { MediaWithDynamicPrefix } from './collections/MediaWithDynamicPrefix.js'
import { MediaWithPrefix } from './collections/MediaWithPrefix.js'
import { Users } from './collections/Users.js'
import {
  mediaSlug,
  mediaWithAlwaysInsertFieldsSlug,
  mediaWithDirectAccessSlug,
  mediaWithDynamicPrefixSlug,
  mediaWithPrefixSlug,
  prefix,
} from './shared.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

dotenv.config({
  path: path.resolve(dirname, '../plugin-cloud-storage/.env.emulated'),
})

// TODO: Load this into CI or have shared creds
dotenv.config({
  path: path.resolve(dirname, '.env'),
})

export default buildConfigWithDefaults({
  suite: 'storage-vercel-blob',
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [
      Media,
      MediaWithAlwaysInsertFields,
      MediaWithDirectAccess,
      MediaWithDynamicPrefix,
      MediaWithPrefix,
      Users,
    ],
    storage: [
      vercelBlobStorage({
        collections: {
          [mediaSlug]: true,
          [mediaWithDirectAccessSlug]: {
            disableNextbaseAccessControl: true,
          },
          [mediaWithDynamicPrefixSlug]: true,
          [mediaWithPrefixSlug]: {
            prefix,
          },
        },
        token: process.env.BLOB_READ_WRITE_TOKEN,
      }),
      // Plugin disabled: the prefix field should still be inserted by default
      vercelBlobStorage({
        collections: {
          [mediaWithAlwaysInsertFieldsSlug]: {
            prefix: '',
          },
        },
        enabled: false,
        token: process.env.BLOB_READ_WRITE_TOKEN,
      }),
    ],
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
    upload: {
      transformers: [
        proveSourceHashTransformer,
        sharpTransformer({
          collections: {
            [mediaSlug]: storageMediaSharpOptions,
            [mediaWithDirectAccessSlug]: {
              variants: [{ name: 'thumbnail', width: 400, height: 300, crop: 'center' }],
            },
          },
        }),
      ],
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
