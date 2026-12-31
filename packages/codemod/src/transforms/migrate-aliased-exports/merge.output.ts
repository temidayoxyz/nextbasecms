import type { Column } from 'nextbase'
import { APIError } from 'nextbase'

import { headersWithCors } from 'nextbase'

export const fail = () => new APIError('boom', 500)
export const cors = headersWithCors
export type Col = Column
