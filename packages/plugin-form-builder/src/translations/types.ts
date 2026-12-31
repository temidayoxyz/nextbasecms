import type { Language } from '@nextbasecms/translations'

import type { enTranslations } from './languages/en.js'

export type PluginDefaultTranslationsObject = typeof enTranslations

export type PluginLanguage = Language<PluginDefaultTranslationsObject>
