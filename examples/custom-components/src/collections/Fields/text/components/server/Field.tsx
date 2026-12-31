import type { TextFieldServerProps } from 'nextbase'
import type React from 'react'

import { TextField } from '@nextbasecms/ui'

export const CustomTextFieldServer: React.FC<TextFieldServerProps> = ({
  clientField,
  path,
  schemaPath,
  permissions,
}) => {
  return (
    <TextField field={clientField} path={path} schemaPath={schemaPath} permissions={permissions} />
  )
}
