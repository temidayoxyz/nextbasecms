import type { RadioFieldServerProps } from 'nextbase'
import type React from 'react'

import { RadioGroupField } from '@nextbasecms/ui'

export const CustomRadioFieldServer: React.FC<RadioFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <RadioGroupField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
