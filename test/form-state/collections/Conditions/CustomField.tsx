import type { TextFieldServerProps } from 'nextbase'
import type React from 'react'

import { TextField } from '@nextbasecms/ui'

export const CustomTextField: React.FC<TextFieldServerProps> = ({
  clientField,
  path,
  nextbase,
  schemaPath,
}) => {
  nextbase.logger.info('RENDERED CUSTOM SERVER COMPONENT')
  return <TextField field={clientField} path={path} schemaPath={schemaPath} />
}
