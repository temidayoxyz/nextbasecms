import { createServerFeature } from '../../../../utilities/createServerFeature.js'

export const InlineToolbarFeature = createServerFeature({
  feature: {
    ClientFeature: '@nextbasecms/richtext-lexical/client#InlineToolbarFeatureClient',
  },
  key: 'toolbarInline',
})
