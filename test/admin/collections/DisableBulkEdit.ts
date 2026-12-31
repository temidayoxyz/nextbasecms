import type { CollectionConfig } from 'nextbase'

export const DisableBulkEdit: CollectionConfig = {
  slug: 'disable-bulk-edit',
  fields: [],
  disableBulkEdit: true,
  versions: false,
}
