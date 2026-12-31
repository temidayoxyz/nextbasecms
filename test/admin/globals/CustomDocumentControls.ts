import type { GlobalConfig } from 'nextbase'

import { customGlobalDocumentControlsSlug } from '../slugs.js'

export const GlobalCustomDocumentControls: GlobalConfig = {
  slug: customGlobalDocumentControlsSlug,
  admin: {
    components: {
      edit: {
        Status: '/components/Status/index.tsx#Status',
      },
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
  ],
  versions: {
    drafts: true,
  },
}
