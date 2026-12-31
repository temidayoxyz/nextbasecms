import type { I18n } from '@nextbasecms/translations'
import type { BaseNextbase, Config, LanguageOptions, User } from 'nextbase'

import React from 'react'

/* eslint-disable nextbase/no-imports-from-exports-dir -- Server component must reference exports/client bundle for proper client boundary in prod builds */
import {
  FieldLabel,
  AccountLanguageSelector as LanguageSelector,
  AccountResetPreferences as ResetPreferences,
  AccountToggleHelpTooltips as ToggleHelpTooltips,
  AccountToggleHighContrast as ToggleHighContrast,
  AccountToggleTheme as ToggleTheme,
} from '../../../exports/client/index.js'
/* eslint-enable nextbase/no-imports-from-exports-dir */
import './index.css'

const baseClass = 'nextbase-settings'

export const Settings: React.FC<{
  readonly className?: string
  readonly i18n: I18n
  readonly languageOptions: LanguageOptions
  readonly nextbase: BaseNextbase
  readonly theme: Config['admin']['theme']
  readonly user?: User
}> = (props) => {
  const { className, i18n, languageOptions, theme, user } = props

  return (
    <div className={[baseClass, className].filter(Boolean).join(' ')}>
      <h3>{i18n.t('general:nextbaseSettings')}</h3>
      <div className={`${baseClass}__language`}>
        <FieldLabel htmlFor="language-select" label={i18n.t('general:language')} />
        <LanguageSelector languageOptions={languageOptions} />
      </div>
      {theme === 'all' && <ToggleTheme />}
      <div className={`${baseClass}__accessibility`}>
        <h4>{i18n.t('general:accessibilitySettings')}</h4>
        <ToggleHighContrast />
        <ToggleHelpTooltips />
      </div>
      <ResetPreferences user={user} />
    </div>
  )
}
