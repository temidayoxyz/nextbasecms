import { seoPlugin } from '@nextbasecms/plugin-seo'
import { buildConfig } from 'nextbase'

export default buildConfig({
  plugins: [
    seoPlugin({
      collections: ['pages'],
      generateTitle: ({ doc }) => doc.title,
      // TODO: seoPlugin no longer accepts generateURL. Add generateFrontendURL to your collections and globals instead: /docs/configuration/collections#frontend-url
    }),
  ],
})
