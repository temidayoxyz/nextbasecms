import { buildConfig } from 'nextbase'

const localization = {
  defaultLocale: 'en',
  locales: ['en', 'es'],
}

export default buildConfig({ localization })
