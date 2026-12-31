import type { GlobalConfig } from 'nextbase'

import { localizedGlobalSlug } from '../slugs.js'

const LocalizedGlobal: GlobalConfig = {
  slug: localizedGlobalSlug,
  fields: [
    {
      name: 'title',
      type: 'text',
      localized: true,
    },
    {
      name: 'content',
      type: 'text',
      localized: true,
    },
  ],
  versions: {
    drafts: {},
  },
}

export default LocalizedGlobal
