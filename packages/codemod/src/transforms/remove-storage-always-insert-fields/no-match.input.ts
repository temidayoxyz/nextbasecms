import { s3Storage as nextbaseS3Storage } from '@nextbasecms/storage-s3'

const options = {
  alwaysInsertFields: true,
  bucket: 'media',
  collections: { media: true },
}

const s3Storage = (value: typeof options) => value

export const indirectStorage = nextbaseS3Storage(options)
export const unrelatedStorage = s3Storage({
  alwaysInsertFields: true,
  bucket: 'media',
  collections: { media: true },
})
export const spreadBeforeProperty = nextbaseS3Storage({
  ...options,
  alwaysInsertFields: false,
})
export const spreadAfterProperty = nextbaseS3Storage({
  alwaysInsertFields: false,
  ...options,
})
