import type { RelationshipFieldServerProps } from 'nextbase'
import type React from 'react'

import { RelationshipField } from '@nextbasecms/ui'

export const CustomRelationshipFieldServer: React.FC<RelationshipFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <RelationshipField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
