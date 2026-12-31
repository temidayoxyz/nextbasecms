import type { CheckboxFieldServerProps } from 'nextbase'
import type React from 'react'

import { CheckboxField } from '@nextbasecms/ui'

export const CustomCheckboxFieldServer: React.FC<CheckboxFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <CheckboxField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
