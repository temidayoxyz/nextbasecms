import { buildConfig } from 'nextbase'

export default buildConfig({
  localization: {
    defaultLocale: 'en',
    defaultLocalePublishOption: 'active',
    locales: ['en', 'es'],
  },
})
