import type { PointFieldServerProps } from 'nextbase'
import type React from 'react'

import { PointField } from '@nextbasecms/ui'

export const CustomPointFieldServer: React.FC<PointFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <PointField field={clientField} path={path} schemaPath={schemaPath} permissions={permissions} />
  )
}
