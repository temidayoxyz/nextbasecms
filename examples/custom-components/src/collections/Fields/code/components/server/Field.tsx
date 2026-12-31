import type { CodeFieldServerProps } from 'nextbase'
import type React from 'react'

import { CodeField } from '@nextbasecms/ui'

export const CustomCodeFieldServer: React.FC<CodeFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <CodeField field={clientField} path={path} schemaPath={schemaPath} permissions={permissions} />
  )
}
