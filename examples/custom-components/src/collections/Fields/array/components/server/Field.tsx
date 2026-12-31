import type { ArrayFieldServerProps } from 'nextbase'
import type React from 'react'

import { ArrayField } from '@nextbasecms/ui'

export const CustomArrayFieldServer: React.FC<ArrayFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <ArrayField field={clientField} path={path} schemaPath={schemaPath} permissions={permissions} />
  )
}
