import type { GlobalConfig } from 'nextbase'

import { versionsDisabledGlobalSlug } from '../slugs.js'

export const VersionsDisabledGlobal: GlobalConfig = {
  slug: versionsDisabledGlobalSlug,
  access: {
    readVersions: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  versions: false,
}
