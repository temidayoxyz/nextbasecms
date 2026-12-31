import type { GlobalConfig } from 'nextbase'

import { settingsGlobalSlug } from '../slugs.js'

export const Settings: GlobalConfig = {
  slug: settingsGlobalSlug,
  fields: [
    {
      type: 'checkbox',
      name: 'canAccessProtected',
    },
  ],
  versions: false,
}
