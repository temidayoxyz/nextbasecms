import type { NextbaseRequest, User } from 'nextbase'

type Args = {
  collectionSlug?: string
  globalSlug?: string
  id?: number | string
  req: NextbaseRequest
  updateLastEdited?: boolean
}

type Result = {
  isLocked: boolean
  lastEditedAt: string
  user: User
}

const lockDurationDefault = 300 // Default 5 minutes in seconds

export const handleFormStateLocking = async ({
  id,
  collectionSlug,
  globalSlug,
  req,
  updateLastEdited,
}: Args): Promise<Result> => {
  let result: Result

  // Check if the locked-documents collection exists
  if (!req.nextbase.collections?.['nextbase-locked-documents']) {
    // If the collection doesn't exist, locking is not available
    return result
  }

  if (id || globalSlug) {
    let lockedDocumentQuery

    if (collectionSlug) {
      lockedDocumentQuery = {
        and: [
          { 'document.relationTo': { equals: collectionSlug } },
          { 'document.value': { equals: id } },
        ],
      }
    } else if (globalSlug) {
      lockedDocumentQuery = {
        and: [{ globalSlug: { equals: globalSlug } }],
      }
    }

    const lockDocumentsProp = collectionSlug
      ? req.nextbase.collections?.[collectionSlug]?.config.lockDocuments
      : req.nextbase.config.globals.find((g) => g.slug === globalSlug)?.lockDocuments

    const lockDuration =
      typeof lockDocumentsProp === 'object' ? lockDocumentsProp.duration : lockDurationDefault
    const lockDurationInMilliseconds = lockDuration * 1000
    const now = new Date().getTime()

    if (lockedDocumentQuery) {
      // Query where the lock is newer than the current time minus the lock duration
      lockedDocumentQuery.and.push({
        updatedAt: {
          greater_than: new Date(now - lockDurationInMilliseconds).toISOString(),
        },
      })

      const lockedDocument = await req.nextbase.findOne({
        collection: 'nextbase-locked-documents',
        depth: 1,
        overrideAccess: false,
        user: req.user,
        where: lockedDocumentQuery,
      })

      if (lockedDocument) {
        result = {
          isLocked: true,
          lastEditedAt: lockedDocument.updatedAt,
          user: lockedDocument.user?.value,
        }

        const lockOwnerID =
          typeof lockedDocument.user?.value === 'object'
            ? lockedDocument.user?.value?.id
            : lockedDocument.user?.value
        // Should only update doc if the incoming / current user is also the owner of the locked doc
        if (updateLastEdited && req.user && lockOwnerID === req.user.id) {
          await req.nextbase.db.updateOne({
            id: lockedDocument.id,
            collection: 'nextbase-locked-documents',
            data: {},
            returning: false,
          })
        }
      } else {
        // If NO ACTIVE lock document exists, first delete any expired locks and then create a fresh lock
        // Where updatedAt is older than the duration that is specified in the config
        let deleteExpiredLocksQuery

        if (collectionSlug) {
          deleteExpiredLocksQuery = {
            and: [
              { 'document.relationTo': { equals: collectionSlug } },
              {
                updatedAt: {
                  less_than: new Date(now - lockDurationInMilliseconds).toISOString(),
                },
              },
            ],
          }
        } else if (globalSlug) {
          deleteExpiredLocksQuery = {
            and: [
              { globalSlug: { equals: globalSlug } },
              {
                updatedAt: {
                  less_than: new Date(now - lockDurationInMilliseconds).toISOString(),
                },
              },
            ],
          }
        }

        await req.nextbase.db.deleteMany({
          collection: 'nextbase-locked-documents',
          where: deleteExpiredLocksQuery,
        })

        await req.nextbase.db.create({
          collection: 'nextbase-locked-documents',
          data: {
            document: collectionSlug
              ? {
                  relationTo: collectionSlug,
                  value: id,
                }
              : undefined,
            globalSlug: globalSlug ? globalSlug : undefined,
            user: {
              relationTo: req.user.collection,
              value: req.user.id,
            },
          },
          returning: false,
        })

        result = {
          isLocked: true,
          lastEditedAt: new Date().toISOString(),
          user: req.user,
        }
      }
    }
  }

  return result
}
