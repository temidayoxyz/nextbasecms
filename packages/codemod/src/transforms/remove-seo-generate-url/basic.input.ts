import { seoPlugin } from '@nextbasecms/plugin-seo'
import { buildConfig } from 'nextbase'

export default buildConfig({
  plugins: [
    seoPlugin({
      collections: ['pages'],
      generateTitle: ({ doc }) => doc.title,
      generateURL: ({ doc }) => `https://example.com/${doc.slug}`,
    }),
  ],
})
