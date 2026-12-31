import { buildConfig } from 'nextbase'

export default buildConfig({
  localization: {
    defaultLocale: 'en',
    defaultLocalePublishOption: 'all',
    locales: ['en', 'es'],
  },
})
