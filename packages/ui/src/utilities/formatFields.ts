import type { Field } from 'nextbase'

import { fieldAffectsData, fieldIsID } from 'nextbase/shared'

export const formatFields = (fields: Field[], isEditing?: boolean): Field[] =>
  isEditing ? fields.filter((field) => !fieldAffectsData(field) || !fieldIsID(field)) : fields
