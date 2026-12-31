import type { Column } from '@nextbasecms/ui'
import { APIError } from 'nextbase'

import { headersWithCors } from '@nextbasecms/next/utilities'

export const fail = () => new APIError('boom', 500)
export const cors = headersWithCors
export type Col = Column
