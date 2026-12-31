import { createServerFeature } from '../../../../utilities/createServerFeature.js'

export const TestRecorderFeature = createServerFeature({
  feature: {
    ClientFeature: '@nextbasecms/richtext-lexical/client#TestRecorderFeatureClient',
  },
  key: 'testRecorder',
})
