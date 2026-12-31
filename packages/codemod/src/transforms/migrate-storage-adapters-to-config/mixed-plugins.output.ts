import { searchPlugin } from '@nextbasecms/plugin-search'
import { s3Storage } from '@nextbasecms/storage-s3'
import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [],
  plugins: [
    searchPlugin({
      collections: ['posts'],
    })
  ],
  storage: [s3Storage({
        bucket: process.env.S3_BUCKET,
        collections: { media: true },
        config: { region: process.env.S3_REGION },
    })],
})
