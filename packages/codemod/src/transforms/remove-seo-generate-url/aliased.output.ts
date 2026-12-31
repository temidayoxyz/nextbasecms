import { seoPlugin as nextbaseSEO } from '@nextbasecms/plugin-seo'
import type { GenerateURL } from '@nextbasecms/plugin-seo/types'

const generateURL: GenerateURL = ({ doc }) => `/${doc.slug}`

export const seo = nextbaseSEO({
  // TODO: seoPlugin no longer accepts generateURL. Add generateFrontendURL to your collections and globals instead: /docs/configuration/collections#frontend-url
  globals: ['header'],
})
