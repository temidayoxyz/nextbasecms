import { azureStorage } from '@nextbasecms/storage-azure'
import { buildConfig } from 'nextbase'

export default buildConfig({
  storage: [
    azureStorage({
      collections: { media: true },
      clientUploads: { chunkLargeFiles: true },
    }),
  ],
})
