import type { DateFieldServerProps } from 'nextbase'
import type React from 'react'

import { DateTimeField } from '@nextbasecms/ui'

export const CustomDateFieldServer: React.FC<DateFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <DateTimeField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
