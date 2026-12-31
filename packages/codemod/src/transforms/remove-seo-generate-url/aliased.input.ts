import { seoPlugin as nextbaseSEO } from '@nextbasecms/plugin-seo'
import type { GenerateURL } from '@nextbasecms/plugin-seo/types'

const generateURL: GenerateURL = ({ doc }) => `/${doc.slug}`

export const seo = nextbaseSEO({
  generateURL,
  globals: ['header'],
})
