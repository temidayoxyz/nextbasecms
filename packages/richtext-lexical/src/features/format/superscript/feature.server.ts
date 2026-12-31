import { createServerFeature } from '../../../utilities/createServerFeature.js'

export const SuperscriptFeature = createServerFeature({
  feature: {
    ClientFeature: '@nextbasecms/richtext-lexical/client#SuperscriptFeatureClient',
  },
  key: 'superscript',
})
