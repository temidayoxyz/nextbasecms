import type { Column, ListViewSlots } from '@nextbasecms/ui'

import { EntityType, formatAdminURL, mergeListSearchAndWhere } from '@nextbasecms/ui/shared'
import { headersWithCors, mergeHeaders } from '@nextbasecms/next/utilities'

export type Args = {
  column: Column
  slots: ListViewSlots
}

export const buildHeaders = (a: Headers, b: Headers) => mergeHeaders(a, b)
export const cors = headersWithCors
export const buildWhere = mergeListSearchAndWhere
export const buildURL = formatAdminURL
export const collectionType = EntityType.collection
