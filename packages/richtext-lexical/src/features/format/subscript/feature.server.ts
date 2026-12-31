import { createServerFeature } from '../../../utilities/createServerFeature.js'

export const SubscriptFeature = createServerFeature({
  feature: {
    ClientFeature: '@nextbasecms/richtext-lexical/client#SubscriptFeatureClient',
  },
  key: 'subscript',
})
