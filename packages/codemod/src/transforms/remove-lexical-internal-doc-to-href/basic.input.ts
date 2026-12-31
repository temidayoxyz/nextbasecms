import { LinkFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'
import { LinkJSXConverter } from '@nextbasecms/richtext-lexical/react'

export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures,
    LinkFeature({
      enabledCollections: ['pages'],
      internalDocToHref: ({ linkNode }) => `/${linkNode.fields.doc?.value.slug}`,
    }),
  ],
})

export const converters = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref: ({ linkNode }) => `/${linkNode.fields.doc?.value.slug}` }),
})
