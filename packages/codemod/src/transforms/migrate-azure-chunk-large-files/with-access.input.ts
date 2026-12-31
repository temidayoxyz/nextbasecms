import { azureStorage } from '@nextbasecms/storage-azure'
import { buildConfig } from 'nextbase'

export default buildConfig({
  storage: [
    azureStorage({
      collections: { media: true },
      clientUploads: { access: ({ req }) => Boolean(req.user), chunkLargeFiles: true },
    }),
  ],
})
