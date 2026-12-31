import { FixedToolbarFeature, lexicalEditor } from '@nextbasecms/richtext-lexical'

export const editor = lexicalEditor({
  features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()],
})
