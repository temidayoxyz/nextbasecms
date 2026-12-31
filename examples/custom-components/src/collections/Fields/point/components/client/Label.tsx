'use client'
import type { PointFieldLabelClientProps } from 'nextbase'

import { FieldLabel } from '@nextbasecms/ui'
import React from 'react'

export const CustomPointFieldLabelClient: React.FC<PointFieldLabelClientProps> = ({
  field,
  path,
}) => {
  return <FieldLabel label={field?.label || field?.name} path={path} required={field?.required} />
}
