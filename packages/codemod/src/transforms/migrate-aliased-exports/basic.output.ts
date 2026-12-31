import type { Column, ListViewSlots } from 'nextbase'

import { EntityType, formatAdminURL, mergeListSearchAndWhere } from 'nextbase/shared'
import { headersWithCors, mergeHeaders } from 'nextbase'

export type Args = {
  column: Column
  slots: ListViewSlots
}

export const buildHeaders = (a: Headers, b: Headers) => mergeHeaders(a, b)
export const cors = headersWithCors
export const buildWhere = mergeListSearchAndWhere
export const buildURL = formatAdminURL
export const collectionType = EntityType.collection
