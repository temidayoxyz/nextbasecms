import type { CollectionAdminOptions, Document, NextbaseRequest, ViewTypes } from 'nextbase'

import { getDocumentListItemURL } from './getDocumentListItemURL.js'

/** Resolve navigation on the server so table cells and grid cards honor the same hook. */
export const resolveDocumentListItemURL = ({
  collectionSlug,
  doc,
  formatDocURL,
  hierarchyParentFieldName,
  req,
  viewType,
}: {
  collectionSlug: string
  doc: Document
  formatDocURL?: CollectionAdminOptions['formatDocURL']
  hierarchyParentFieldName?: string
  req: NextbaseRequest
  viewType?: ViewTypes
}): null | string => {
  const defaultURL = getDocumentListItemURL({
    adminRoute: req.nextbase.config.routes?.admin || '/admin',
    collectionSlug,
    documentID: doc.id,
    hierarchyParentFieldName,
    viewType,
  })

  if (typeof formatDocURL !== 'function') {
    return defaultURL
  }

  const customURL = formatDocURL({ collectionSlug, defaultURL, doc, req, viewType })

  return typeof customURL === 'string' ? customURL : null
}
