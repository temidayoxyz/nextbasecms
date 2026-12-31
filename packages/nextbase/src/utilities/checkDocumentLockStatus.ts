import type { TypeWithID } from '../collections/config/types.js'
import type { JsonObject, NextbaseRequest, Where } from '../types/index.js'

import { Locked } from '../errors/index.js'
import { lockedDocumentsCollectionSlug } from '../locked-documents/config.js'

type CheckDocumentLockStatusArgs = {
  collectionSlug?: string
  globalSlug?: string
  id?: number | string
  lockDurationDefault?: number
  lockErrorMessage?: string
  overrideLock?: boolean
  req: NextbaseRequest
}

export const checkDocumentLockStatus = async ({
  id,
  collectionSlug,
  globalSlug,
  lockDurationDefault = 300, // Default 5 minutes in seconds
  lockErrorMessage,
  overrideLock = true,
  req,
}: CheckDocumentLockStatusArgs): Promise<void> => {
  const { nextbase } = req

  // Check if the locked-documents collection exists
  if (!nextbase.collections?.[lockedDocumentsCollectionSlug]) {
    // If the collection doesn't exist, locking is not available
    return
  }

  // Retrieve the lockDocuments property for either collection or global
  const lockDocumentsProp = collectionSlug
    ? nextbase.collections?.[collectionSlug]?.config?.lockDocuments
    : nextbase.config?.globals?.find((g) => g.slug === globalSlug)?.lockDocuments

  const isLockingEnabled = lockDocumentsProp !== false

  let lockedDocumentQuery = {}

  if (collectionSlug) {
    lockedDocumentQuery = {
      and: [
        { 'document.relationTo': { equals: collectionSlug } },
        { 'document.value': { equals: id } },
      ],
    }
  } else if (globalSlug) {
    lockedDocumentQuery = { globalSlug: { equals: globalSlug } }
  } else {
    throw new Error('Either collectionSlug or globalSlug must be provided.')
  }

  if (!isLockingEnabled) {
    return
  }

  // Only perform lock checks if overrideLock is false and locking is enabled
  if (!overrideLock) {
    const defaultLockErrorMessage = collectionSlug
      ? `Document with ID ${id} is currently locked by another user and cannot be modified.`
      : `Global document with slug "${globalSlug}" is currently locked by another user and cannot be modified.`

    const finalLockErrorMessage = lockErrorMessage || defaultLockErrorMessage

    const findLocks = (nextbase.db.findDocumentLocks ?? nextbase.db.find).bind(nextbase.db)
    const lockedDocumentResult = await findLocks<JsonObject & TypeWithID>({
      collection: lockedDocumentsCollectionSlug,
      limit: 1,
      pagination: false,
      req: nextbase.db.findDocumentLocks ? req : undefined,
      sort: '-updatedAt',
      where: lockedDocumentQuery,
    })

    // If there's a locked document, check lock conditions
    const lockedDoc = lockedDocumentResult?.docs[0]
    if (lockedDoc) {
      const lastEditedAt = new Date(lockedDoc?.updatedAt).getTime()
      const now = new Date().getTime()

      const lockDuration =
        typeof lockDocumentsProp === 'object' ? lockDocumentsProp.duration : lockDurationDefault

      const lockDurationInMilliseconds = lockDuration * 1000
      const currentUserId = req.user?.id

      // document is locked by another user and the lock hasn't expired
      if (
        lockedDoc.user?.value !== currentUserId &&
        now - lastEditedAt <= lockDurationInMilliseconds
      ) {
        throw new Locked(finalLockErrorMessage)
      }
    }
  }

  // Perform the delete operation regardless of overrideLock status
  await nextbase.db.deleteMany({
    collection: lockedDocumentsCollectionSlug,
    // Not passing req fails on postgres
    req: nextbase.db.name === 'mongoose' ? undefined : req,
    where: lockedDocumentQuery,
  })
}

type BulkLockArgs = {
  collectionSlug: string
  ids: (number | string)[]
  req: NextbaseRequest
}

const buildBulkLockedDocumentQuery = (collectionSlug: string, ids: (number | string)[]): Where => ({
  and: [{ 'document.relationTo': { equals: collectionSlug } }, { 'document.value': { in: ids } }],
})

const isLockingAvailable = (collectionSlug: string, req: NextbaseRequest): boolean => {
  const { nextbase } = req

  if (!nextbase.collections?.[lockedDocumentsCollectionSlug]) {
    return false
  }

  return nextbase.collections?.[collectionSlug]?.config?.lockDocuments !== false
}

/**
 * Batched counterpart to `checkDocumentLockStatus`. Resolves the lock state of every id with a
 * single query instead of one per document, and returns the ids that are locked by another user.
 * Callers are expected to report those ids as errors and leave them alone.
 */
export const getLockedDocumentIds = async ({
  collectionSlug,
  ids,
  lockDurationDefault = 300, // Default 5 minutes in seconds
  overrideLock = true,
  req,
}: {
  lockDurationDefault?: number
  overrideLock?: boolean
} & BulkLockArgs): Promise<Set<string>> => {
  const lockedIds = new Set<string>()

  if (overrideLock || !ids.length || !isLockingAvailable(collectionSlug, req)) {
    return lockedIds
  }

  const { nextbase } = req
  const lockDocumentsProp = nextbase.collections?.[collectionSlug]?.config?.lockDocuments

  const findLocks = (nextbase.db.findDocumentLocks ?? nextbase.db.find).bind(nextbase.db)
  const lockedDocumentResult = await findLocks<JsonObject & TypeWithID>({
    collection: lockedDocumentsCollectionSlug,
    limit: 0,
    pagination: false,
    req: nextbase.db.findDocumentLocks ? req : undefined,
    sort: '-updatedAt',
    where: buildBulkLockedDocumentQuery(collectionSlug, ids),
  })

  const lockDuration =
    typeof lockDocumentsProp === 'object' ? lockDocumentsProp.duration : lockDurationDefault

  const lockDurationInMilliseconds = lockDuration * 1000
  const currentUserId = req.user?.id
  const now = new Date().getTime()
  const resolved = new Set<string>()

  for (const lockedDoc of lockedDocumentResult?.docs ?? []) {
    const documentId = String(lockedDoc.document?.value)

    // Sorted by -updatedAt, so the first row seen for an id is its most recent lock
    if (resolved.has(documentId)) {
      continue
    }
    resolved.add(documentId)

    const lastEditedAt = new Date(lockedDoc?.updatedAt).getTime()

    // document is locked by another user and the lock hasn't expired
    if (
      lockedDoc.user?.value !== currentUserId &&
      now - lastEditedAt <= lockDurationInMilliseconds
    ) {
      lockedIds.add(documentId)
    }
  }

  return lockedIds
}

/**
 * Batched counterpart to the lock cleanup `checkDocumentLockStatus` performs, so that bulk
 * operations release every lock in one query instead of one per document.
 */
export const deleteDocumentLocks = async ({
  collectionSlug,
  ids,
  req,
}: BulkLockArgs): Promise<void> => {
  const { nextbase } = req

  if (!ids.length || !isLockingAvailable(collectionSlug, req)) {
    return
  }

  await nextbase.db.deleteMany({
    collection: lockedDocumentsCollectionSlug,
    // Not passing req fails on postgres
    req: nextbase.db.name === 'mongoose' ? undefined : req,
    where: buildBulkLockedDocumentQuery(collectionSlug, ids),
  })
}
