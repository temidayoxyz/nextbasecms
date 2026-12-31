import type { SelectFieldClient } from 'nextbase'

export type Props = {
  id: string
  onChange?: (val: string) => void
  readOnly?: boolean
  required?: boolean
  selectedTimezone?: string
} & Pick<SelectFieldClient, 'options'>
