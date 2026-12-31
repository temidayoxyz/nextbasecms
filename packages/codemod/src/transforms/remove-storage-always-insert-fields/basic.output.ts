import { cloudStoragePlugin } from '@nextbasecms/plugin-cloud-storage'
import { azureStorage } from '@nextbasecms/storage-azure'
import { gcsStorage } from '@nextbasecms/storage-gcs'
import { r2Storage } from '@nextbasecms/storage-r2'
import { s3Storage } from '@nextbasecms/storage-s3'
import { vercelBlobStorage } from '@nextbasecms/storage-vercel-blob'

export const storage = [
  cloudStoragePlugin({
    collections: { media: { adapter: null } },
  }),
  azureStorage({
    collections: { media: true },
    containerName: 'media',
  }),
  gcsStorage({
    bucket: 'media',
    collections: { media: true },
  }),
  r2Storage({
    accountId: 'account',
    bucket: 'media',
    collections: { media: true },
  }),
  s3Storage({
    bucket: 'media',
    collections: { media: true },
  }),
  vercelBlobStorage({
    collections: { media: true },
    token: 'token',
  }),
]
