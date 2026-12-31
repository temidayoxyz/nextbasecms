import { cloudStoragePlugin } from '@nextbasecms/plugin-cloud-storage'
import { azureStorage } from '@nextbasecms/storage-azure'
import { gcsStorage } from '@nextbasecms/storage-gcs'
import { r2Storage } from '@nextbasecms/storage-r2'
import { s3Storage } from '@nextbasecms/storage-s3'
import { vercelBlobStorage } from '@nextbasecms/storage-vercel-blob'

export const storage = [
  cloudStoragePlugin({
    alwaysInsertFields: true,
    collections: { media: { adapter: null } },
  }),
  azureStorage({
    alwaysInsertFields: false,
    collections: { media: true },
    containerName: 'media',
  }),
  gcsStorage({
    alwaysInsertFields: process.env.ALWAYS_INSERT_FIELDS === 'true',
    bucket: 'media',
    collections: { media: true },
  }),
  r2Storage({
    accountId: 'account',
    alwaysInsertFields: true,
    bucket: 'media',
    collections: { media: true },
  }),
  s3Storage({
    alwaysInsertFields: true,
    bucket: 'media',
    collections: { media: true },
  }),
  vercelBlobStorage({
    alwaysInsertFields: true,
    collections: { media: true },
    token: 'token',
  }),
]
