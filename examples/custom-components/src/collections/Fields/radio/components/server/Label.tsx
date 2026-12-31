import type { RadioFieldLabelServerProps } from 'nextbase'

import { FieldLabel } from '@nextbasecms/ui'
import React from 'react'

export const CustomRadioFieldLabelServer: React.FC<RadioFieldLabelServerProps> = ({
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
