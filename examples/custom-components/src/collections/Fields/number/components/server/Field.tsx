import type { NumberFieldServerProps } from 'nextbase'
import type React from 'react'

import { NumberField } from '@nextbasecms/ui'

export const CustomNumberFieldServer: React.FC<NumberFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <NumberField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
