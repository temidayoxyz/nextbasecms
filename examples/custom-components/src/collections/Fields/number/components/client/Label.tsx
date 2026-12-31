'use client'
import type { NumberFieldLabelClientProps } from 'nextbase'

import { FieldLabel } from '@nextbasecms/ui'
import React from 'react'

export const CustomNumberFieldLabelClient: React.FC<NumberFieldLabelClientProps> = ({
  field,
  path,
}) => {
  return <FieldLabel label={field?.label || field?.name} path={path} required={field?.required} />
}
