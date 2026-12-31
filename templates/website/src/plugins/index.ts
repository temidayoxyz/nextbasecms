import { formBuilderPlugin } from '@nextbasecms/plugin-form-builder'
import { nestedDocsPlugin } from '@nextbasecms/plugin-nested-docs'
import { redirectsPlugin } from '@nextbasecms/plugin-redirects'
import { seoPlugin } from '@nextbasecms/plugin-seo'
import { searchPlugin } from '@nextbasecms/plugin-search'
import type { Plugin } from 'nextbase'
import { revalidateRedirects } from '@/hooks/revalidateRedirects'
import type { GenerateTitle } from '@nextbasecms/plugin-seo/types'
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'
import { searchFields } from '@/search/fieldOverrides'
import { beforeSyncWithSearch } from '@/search/beforeSync'

import type { Page, Post } from '@/nextbase-types'

import { siteName } from '@/utilities/siteName'
import { recentContent } from './recentContent'

const generateTitle: GenerateTitle<Post | Page> = ({ doc }) => {
  return doc?.title ? `${doc.title} | ${siteName}` : siteName
}

export const plugins: Plugin[] = [
  recentContent({ collections: ['posts', 'pages'] }),
  redirectsPlugin({
    collections: ['pages', 'posts'],
    overrides: {
      hooks: {
        afterChange: [revalidateRedirects],
        afterDelete: [revalidateRedirects],
      },
    },
  }),
  nestedDocsPlugin({
    collections: ['categories'],
    generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
  }),
  seoPlugin({
    generateTitle,
  }),
  formBuilderPlugin({
    fields: {
      payment: false,
    },
    formOverrides: {
      fields: ({ defaultFields }) => {
        return defaultFields.map((field) => {
          if ('name' in field && field.name === 'confirmationMessage') {
            return {
              ...field,
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    FixedToolbarFeature(),
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                  ]
                },
              }),
            }
          }
          return field
        })
      },
    },
  }),
  searchPlugin({
    collections: ['posts'],
    beforeSync: beforeSyncWithSearch,
    searchOverrides: {
      fields: ({ defaultFields }) => {
        return [...defaultFields, ...searchFields]
      },
    },
  }),
]
