import { customTransformer } from './customTransformer.js'
import { buildConfig } from 'nextbase'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'

export default buildConfig({
  collections: [
    {
      slug: 'media',
      fields: [],
      upload: {},
    },
  ],
  upload: {
    abortOnLimit: true,
    transformers: [customTransformer(), sharpTransformer({ collections: { media: { variants: [{ name: 'square', height: 400, width: 400 }] } } })],
  },
})
