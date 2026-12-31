import { cloudStoragePlugin } from '@nextbasecms/plugin-cloud-storage'
import path from 'path'
import { fileURLToPath } from 'url'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { publicVersionedCloudAdapter } from '../plugin-cloud-storage/versionedCloudStorage.js'
import { DynamicMedia } from './collections/DynamicMedia.js'
import { PublicCloudMedia } from './collections/PublicCloudMedia.js'
import { RestrictedDynamicMedia } from './collections/RestrictedDynamicMedia.js'
import { VersionedCloudMedia } from './collections/VersionedCloudMedia.js'
import { VersionedDynamicMedia } from './collections/VersionedDynamicMedia.js'
import { publicCloudMediaSlug, versionedCloudMediaSlug } from './shared.js'
import {
  declinedArchiveTransformer,
  requestCropTransformer,
  uploadCropTransformer,
  uploadStageTransformer,
} from './transformers.js'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfigWithDefaults({
  suite: 'upload-dynamic',
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [
      DynamicMedia,
      PublicCloudMedia,
      RestrictedDynamicMedia,
      VersionedDynamicMedia,
      VersionedCloudMedia,
    ],
    localization: { defaultLocale: 'en', locales: ['en', 'es'] },
    plugins: [
      cloudStoragePlugin({
        collections: {
          [publicCloudMediaSlug]: {
            adapter: publicVersionedCloudAdapter,
            disableNextbaseAccessControl: true,
          },
          [versionedCloudMediaSlug]: {
            adapter: publicVersionedCloudAdapter,
            disableNextbaseAccessControl: true,
          },
        },
      }),
    ],
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
    upload: {
      transformers: [
        uploadCropTransformer,
        uploadStageTransformer,
        requestCropTransformer,
        declinedArchiveTransformer,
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
