import type {
  CollectionSlug,
  FlattenedField,
  GlobalSlug,
  NextbaseRequest,
  SanitizedCollectionConfig,
  SanitizedCollectionPermission,
  SanitizedGlobalConfig,
  SanitizedGlobalPermission,
} from '../../index.js'
import type { SchemaPurpose } from '../configToJSONSchema.js'
import type { EntityInputSchema } from './types.js'

import { entityToStandaloneJSONSchema } from '../configToJSONSchema.js'
import { filterFieldsByAccess } from './filterFieldsByAccess.js'
import { sanitizeEntitySchema } from './sanitizeEntitySchema.js'

export const getCollectionInputSchema = ({
  collectionSlug,
  permissions,
  req,
  schemaPurpose = 'discovery',
}: {
  collectionSlug: CollectionSlug
  permissions?: SanitizedCollectionPermission
  req: NextbaseRequest
  /** Defaults to discovery for CLI and MCP clients. */
  schemaPurpose?: SchemaPurpose
}): EntityInputSchema | null => {
  const collection = req.nextbase.collections[collectionSlug]?.config

  if (!collection) {
    return null
  }

  if (!permissions) {
    return buildEntityInputSchema({ entity: collection, req, schemaPurpose })
  }

  const fieldsAllowedByAccess = filterFieldsByAccess({
    blocks: req.nextbase.config.blocks,
    fields: collection.flattenedFields,
    permissions,
    shouldExcludeField: ({ create, update }) => !create && !update,
  })

  return buildEntityInputSchema({
    entity: collection,
    fields: fieldsAllowedByAccess,
    req,
    schemaPurpose,
  })
}

export const getGlobalInputSchema = ({
  globalSlug,
  permissions,
  req,
  schemaPurpose = 'discovery',
}: {
  globalSlug: GlobalSlug
  permissions?: SanitizedGlobalPermission
  req: NextbaseRequest
  /** Defaults to discovery for CLI and MCP clients. */
  schemaPurpose?: SchemaPurpose
}): EntityInputSchema | null => {
  const global = req.nextbase.config.globals.find((globalConfig) => globalConfig.slug === globalSlug)

  if (!global) {
    return null
  }

  if (!permissions) {
    return buildEntityInputSchema({ entity: global, req, schemaPurpose })
  }

  const fieldsAllowedByAccess = filterFieldsByAccess({
    blocks: req.nextbase.config.blocks,
    fields: global.flattenedFields,
    permissions,
    shouldExcludeField: ({ create, update }) => !create && !update,
  })

  return buildEntityInputSchema({
    entity: global,
    fields: fieldsAllowedByAccess,
    req,
    schemaPurpose,
  })
}

const buildEntityInputSchema = ({
  entity,
  fields = entity.flattenedFields,
  req,
  schemaPurpose,
}: {
  entity: SanitizedCollectionConfig | SanitizedGlobalConfig
  fields?: FlattenedField[]
  req: NextbaseRequest
  schemaPurpose: SchemaPurpose
}): EntityInputSchema => {
  // The core schema generator reads flattenedFields from the entity and has no fields argument.
  const entityForSchema = { ...entity, flattenedFields: fields }
  const schema = entityToStandaloneJSONSchema({
    config: req.nextbase.config,
    defaultIDType: req.nextbase.db.defaultIDType,
    entity: entityForSchema,
    i18n: req.i18n,
    schemaPurpose,
    variant: 'input',
  }) as unknown as EntityInputSchema

  return sanitizeEntitySchema({ schema, schemaPurpose })
}
