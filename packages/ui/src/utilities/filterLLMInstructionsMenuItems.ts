import type { NextbaseComponent, NextbaseRequest, SanitizedPermissions } from 'nextbase'

import { docAccessOperation, isolateObjectProperty, logError } from 'nextbase'
import { instructionsCollectionSlug } from 'nextbase/shared'

export const filterLLMInstructionsMenuItems = async ({
  collectionSlug,
  globalSlug,
  menuItems,
  permissions,
  req,
}: {
  collectionSlug?: string
  globalSlug?: string
  menuItems?: NextbaseComponent[]
  permissions: SanitizedPermissions
  req: NextbaseRequest
}): Promise<NextbaseComponent[] | undefined> => {
  if (!menuItems?.includes('@nextbasecms/ui#LLMInstructionsMenuItem')) {
    return menuItems
  }

  const targetPermissions = collectionSlug
    ? permissions.collections?.[collectionSlug]
    : globalSlug
      ? permissions.globals?.[globalSlug]
      : undefined
  const collection = req.nextbase.collections[instructionsCollectionSlug]
  let canEdit = false

  if (collection && targetPermissions?.read && targetPermissions.update) {
    try {
      const accessReq = isolateObjectProperty(req, ['fallbackLocale', 'locale', 'query'])

      accessReq.query = { ...req.query }

      const docPermissions = await docAccessOperation({
        id: collectionSlug ? `collection-${collectionSlug}` : `global-${globalSlug}`,
        collection,
        req: accessReq,
      })

      canEdit = Boolean(docPermissions.read && docPermissions.update)
    } catch (err) {
      logError({ err, nextbase: req.nextbase })
    }
  }

  return menuItems?.filter((item) => item !== '@nextbasecms/ui#LLMInstructionsMenuItem' || canEdit)
}
