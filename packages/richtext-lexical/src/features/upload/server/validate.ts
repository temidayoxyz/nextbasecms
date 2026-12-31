import { fieldSchemasToFormState } from '@nextbasecms/ui/forms/fieldSchemasToFormState'
import { isValidID } from 'nextbase'

import type { NodeValidation } from '../../typesServer.js'
import type { UploadFeatureServerProps } from './index.js'
import type { SerializedUploadNode } from './schema.js'

export const uploadValidation = (
  props: UploadFeatureServerProps,
): NodeValidation<SerializedUploadNode> => {
  return async ({
    node,
    validation: {
      options: {
        id,
        data,
        operation,
        preferences,
        req,
        req: { nextbase, t },
      },
    },
  }) => {
    if (!props.enabledCollectionSlugs.includes(node.relationTo)) {
      return t('validation:invalidSelection')
    }

    const idType = nextbase.collections[node.relationTo]?.customIDType || nextbase.db.defaultIDType
    // @ts-expect-error - Fix in Nextbase v4
    const nodeID = node?.value?.id || node?.value // for backwards-compatibility

    if (!isValidID(nodeID, idType)) {
      return t('validation:validUploadID')
    }

    if (!props?.collections) {
      return true
    }

    if (Object.keys(props?.collections).length === 0) {
      return true
    }

    const collection = props?.collections[node.relationTo]

    if (!collection?.fields?.length) {
      return true
    }

    const result = await fieldSchemasToFormState({
      id,
      collectionSlug: node.relationTo,
      data: node?.fields ?? {},
      documentData: data,
      fields: collection.fields,
      fieldSchemaMap: undefined,
      initialBlockData: node?.fields ?? {},
      operation,
      permissions: {},
      preferences,
      renderAllFields: false,
      req,
      schemaPath: '',
    })

    const errorPathsSet = new Set<string>()
    for (const fieldKey in result) {
      const fieldState = result[fieldKey]
      if (fieldState?.errorPaths?.length) {
        for (const errorPath of fieldState.errorPaths) {
          errorPathsSet.add(errorPath)
        }
      }
    }
    const errorPaths = Array.from(errorPathsSet)

    if (errorPaths.length) {
      return 'The following fields are invalid: ' + errorPaths.join(', ')
    }

    return true
  }
}
