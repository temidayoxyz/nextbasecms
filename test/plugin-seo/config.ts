import { fileURLToPath } from 'node:url'
import path from 'path'
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
import type {
  GenerateDescription,
  GenerateImage,
  GenerateTitle,
} from '@nextbasecms/plugin-seo/types'
import type { Field } from 'nextbase'

import { seoPlugin } from '@nextbasecms/plugin-seo'
import { en } from '@nextbasecms/translations/languages/en'
import { es } from '@nextbasecms/translations/languages/es'

import type { Page } from './nextbase-types.js'

import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { devUser } from '../credentials.js'
import { Media } from './collections/Media.js'
import { Pages } from './collections/Pages.js'
import { PagesWithImportedFields } from './collections/PagesWithImportedFields.js'
import { Users } from './collections/Users.js'
import { SiteSettings } from './globals/SiteSettings.js'
import { seed } from './seed/index.js'
import { pagesSlug, siteSettingsSlug } from './shared.js'

const generateTitle: GenerateTitle<Page> = async ({ doc, req }) => {
  if (doc?.id) {
    const storedPage = await req.nextbase.findByID({
      id: doc.id,
      collection: pagesSlug,
      disableErrors: true,
      overrideAccess: true,
      trash: true,
    })

    return `Website.com — ${storedPage?.title || doc.title}`
  }

  return `Website.com — ${doc?.title}`
}

const generateDescription: GenerateDescription<Page> = ({ doc }) => {
  return doc?.excerpt || 'generated description'
}

const generateImage: GenerateImage<Page> = () => {
  return 'generated-image'
}

export default buildConfigWithDefaults({
  config: {
    admin: {
      importMap: {
        baseDir: path.resolve(dirname),
      },
    },
    collections: [Users, Pages, Media, PagesWithImportedFields],
    globals: [SiteSettings],
    i18n: {
      supportedLanguages: {
        en,
        es,
      },
      translations: {
        es: {
          'plugin-seo': {
            autoGenerate: 'Auto-génerar',
          },
        },
      },
    },
    localization: {
      defaultLocale: 'en',
      fallback: true,
      locales: ['en', 'es', 'de'],
    },
    plugins: [
      seoPlugin({
        collections: ['pages'],
        fields: ({ defaultFields }) => {
          const modifiedFields = defaultFields.map((field) => {
            if ('name' in field && field.name === 'title') {
              return {
                ...field,
                admin: {
                  ...field.admin,
                  components: {
                    ...field.admin.components,
                    afterInput: '/components/AfterInput.js#AfterInput',
                    beforeInput: '/components/BeforeInput.js#BeforeInput',
                  },
                },
                required: true,
              } as Field
            }
            return field
          })

          return [
            ...modifiedFields,
            {
              name: 'ogTitle',
              type: 'text',
              label: 'og:title',
            },
          ]
        },
        generateDescription,
        generateImage,
        generateTitle,
        globals: [siteSettingsSlug],
        tabbedUI: true,
        uploadsCollection: 'media',
      }),
    ],
    typescript: {
      outputFile: path.resolve(dirname, 'nextbase-types.ts'),
    },
  },
  seed: async (nextbase) => {
    await nextbase.create({
      collection: 'users',
      data: {
        email: devUser.email,
        password: devUser.password,
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'users',
      data: {
        email: 'editor@example.com',
        password: 'test',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'users',
      data: {
        email: 'non-admin@example.com',
        password: 'test',
      },
      overrideAccess: true,
    })

    await seed(nextbase)
  },
  suite: 'plugin-seo',
})
