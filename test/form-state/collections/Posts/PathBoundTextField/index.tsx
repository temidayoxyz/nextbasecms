'use client'

import type { TextFieldClientProps } from 'nextbase'

import { getTranslation } from '@nextbasecms/translations'
import { TextInput, useField, useTranslation } from '@nextbasecms/ui'
import React from 'react'

export const PathBoundTextField: React.FC<TextFieldClientProps> = ({ field, path, readOnly }) => {
  const { disabled, setValue, value } = useField<string>({ path })
  const { i18n } = useTranslation()

  return (
    <TextInput
      label={getTranslation(field.label, i18n)}
      onChange={(event) => setValue(event.target.value)}
      path={path}
      readOnly={readOnly || disabled}
      value={value || ''}
    />
  )
}
