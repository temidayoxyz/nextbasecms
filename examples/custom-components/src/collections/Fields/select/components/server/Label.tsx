import type { SelectFieldLabelServerProps } from 'nextbase'

import { FieldLabel } from '@nextbasecms/ui'
import React from 'react'

export const CustomSelectFieldLabelServer: React.FC<SelectFieldLabelServerProps> = ({
  clientField,
  path,
}) => {
  return (
    <FieldLabel
      label={clientField?.label || clientField?.name}
      path={path}
      required={clientField?.required}
    />
  )
}
