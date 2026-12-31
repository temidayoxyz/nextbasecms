import type { BlocksFieldServerProps } from 'nextbase'
import type React from 'react'

import { BlocksField } from '@nextbasecms/ui'

export const CustomBlocksFieldServer: React.FC<BlocksFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <BlocksField
      field={clientField}
      path={path}
      schemaPath={schemaPath}
      permissions={permissions}
    />
  )
}
