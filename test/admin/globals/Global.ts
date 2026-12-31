import type { GlobalConfig } from 'nextbase'

import { globalSlug } from '../slugs.js'

export const Global: GlobalConfig = {
  slug: globalSlug,
  admin: {
    components: {
      edit: {
        ...{
          beforeDocumentControls: [
            '/components/BeforeDocumentControls/CustomDraftButton/index.js#CustomDraftButton',
          ],
        },
      },
      views: {
        edit: {
          api: {
            actions: ['/components/actions/GlobalAPIButton/index.js#GlobalAPIButton'],
          },
          default: {
            actions: ['/components/actions/GlobalEditButton/index.js#GlobalEditButton'],
          },
        },
      },
    },
    group: 'Group',
    preview: () => 'https://cms.example.invalid',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'sidebarField',
      type: 'text',
      admin: {
        position: 'sidebar',
      },
    },
  ],
  label: {
    en: 'My Global Label',
  },
  versions: {
    drafts: true,
  },
}
