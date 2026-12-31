import type { FlattenedField } from '../fields/config/types.js'
import type { Nextbase, Where } from '../types/index.js'

import { hasManyRelationshipOperators } from '../types/constants.js'
import { isNestedRelationshipQuery } from './isNestedRelationshipQuery.js'

/**
 * Replaces virtual field names in a `where` query with the database paths they point to.
 */
export const sanitizeWhereQuery = ({
  fields,
  nextbase,
  where,
}: {
  fields: FlattenedField[]
  nextbase: Nextbase
  where: Where
}) => {
  for (const key in where) {
    const value = where[key]

    if (['and', 'or'].includes(key.toLowerCase()) && Array.isArray(value)) {
      for (const where of value) {
        sanitizeWhereQuery({ fields, nextbase, where })
      }
      continue
    }

    const paths = key.split('.')
    let pathHasChanged = false

    let currentFields = fields
    let finalField: FlattenedField | undefined

    for (let i = 0; i < paths.length; i++) {
      const path = paths[i]!
      const field = currentFields.find((each) => each.name === path)

      if (!field) {
        break
      }

      finalField = field

      if ('virtual' in field && field.virtual && typeof field.virtual === 'string') {
        paths[i] = field.virtual
        pathHasChanged = true
      }

      if ('flattenedFields' in field) {
        currentFields = field.flattenedFields
      }

      if (
        (field.type === 'relationship' || field.type === 'upload') &&
        typeof field.relationTo === 'string'
      ) {
        const relatedCollection = nextbase.collections[field.relationTo]
        if (relatedCollection) {
          currentFields = relatedCollection.config.flattenedFields
        }
      }
    }

    // Follow relationship fields so virtual fields on related documents are also resolved.
    sanitizeNestedHasManyRelationshipQueries({ field: finalField, nextbase, value })

    if (pathHasChanged) {
      where[paths.join('.')] = where[key]!
      delete where[key]
    }
  }
}

/**
 * Resolves virtual field paths inside a nested has-many relationship query.
 * The nested query uses fields from the related collection, not fields from the parent collection.
 *
 * @example
 * ```ts
 * {
 *   ingredients: {
 *     contains: {
 *       displayName: { equals: 'Lettuce' }, // `displayName` may be a virtual field
 *     },
 *   },
 * }
 * ```
 */
function sanitizeNestedHasManyRelationshipQueries({
  field,
  nextbase,
  value,
}: {
  field?: FlattenedField
  nextbase: Nextbase
  value: unknown
}): void {
  if (
    !field ||
    (field.type !== 'relationship' && field.type !== 'upload') ||
    !field.hasMany ||
    typeof field.relationTo !== 'string' ||
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return
  }

  const relatedFields = nextbase.collections[field.relationTo]?.config.flattenedFields
  if (!relatedFields) {
    return
  }

  for (const operator of hasManyRelationshipOperators) {
    const nestedWhere = (value as Record<string, unknown>)[operator]

    if (isNestedRelationshipQuery(nestedWhere)) {
      sanitizeWhereQuery({ fields: relatedFields, nextbase, where: nestedWhere })
    }
  }
}
