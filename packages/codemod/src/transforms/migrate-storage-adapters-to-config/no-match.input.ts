import { searchPlugin } from '@nextbasecms/plugin-search'
import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [],
  plugins: [
    searchPlugin({
      collections: ['posts'],
    }),
  ],
})
