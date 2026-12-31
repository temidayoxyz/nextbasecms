import sharp from 'sharp'
import { buildConfig } from 'nextbase'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'

export default buildConfig({
  collections: [
    {
      slug: 'media',
      fields: [],
      upload: {
        staticDir: 'media',
      },
    },
  ],
  upload: { transformers: [sharpTransformer({ sharp, collections: { media: { resizeOptions: {
        width: 200,
        height: 200,
    }, variants: [{ name: 'square', height: 400, width: 400 }], crop: false } } })] },
})
