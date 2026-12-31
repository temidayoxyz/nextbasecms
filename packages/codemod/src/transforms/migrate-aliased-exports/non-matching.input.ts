import type { Field } from 'nextbase'
import { Button } from '@nextbasecms/ui'

import { formatAdminURL } from 'nextbase/shared'

export const Thing = (props: { field: Field }) => Button
export const url = formatAdminURL
