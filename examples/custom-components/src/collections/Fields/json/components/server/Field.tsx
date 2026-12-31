import type { JSONFieldServerProps } from 'nextbase'
import type React from 'react'

import { JSONField } from '@nextbasecms/ui'

export const CustomJSONFieldServer: React.FC<JSONFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <JSONField field={clientField} path={path} schemaPath={schemaPath} permissions={permissions} />
  )
}
