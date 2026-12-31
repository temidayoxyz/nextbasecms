import { LinkFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'
import { LinkJSXConverter } from '@nextbasecms/richtext-lexical/react'

export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    LinkFeature({
      enabledCollections: ['pages'],
      // TODO: internalDocToHref was removed. Internal links now use generateFrontendURL of the linked collection: /docs/configuration/collections#frontend-url
    }),
  ],
})

export const converters = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({
    // TODO: internalDocToHref was removed. Internal links now use generateFrontendURL of the linked collection: /docs/configuration/collections#frontend-url
  }),
})
