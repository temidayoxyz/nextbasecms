import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, NextbaseRequest } from 'nextbase'

interface Args {
  endpoint: string
}

export const getCacheUploadsAfterChangeHook =
  ({ endpoint }: Args): CollectionAfterChangeHook =>
  ({ doc, operation, req }) => {
    if (!req || !process.env.NEXTBASE_CLOUD_CACHE_KEY) {
      return doc
    }

    // WARNING:
    // TODO: Test this for 3.0
    const { nextbaseAPI } = req
    if (nextbaseAPI !== 'local') {
      if (operation === 'update') {
        // Unawaited promise
        void purge({ doc, endpoint, operation, req })
      }
    }
    return doc
  }

export const getCacheUploadsAfterDeleteHook =
  ({ endpoint }: Args): CollectionAfterDeleteHook =>
  ({ doc, req }) => {
    if (!req || !process.env.NEXTBASE_CLOUD_CACHE_KEY) {
      return doc
    }

    const { nextbaseAPI } = req

    // WARNING:
    // TODO: Test this for 3.0
    if (nextbaseAPI !== 'local') {
      // Unawaited promise
      void purge({ doc, endpoint, operation: 'delete', req })
    }
    return doc
  }

type PurgeRequest = {
  doc: any
  endpoint: string
  operation: string
  req: NextbaseRequest
}

async function purge({ doc, endpoint, operation, req }: PurgeRequest) {
  const filePath = doc.url

  if (!filePath) {
    req.nextbase.logger.error({
      msg: 'No url found on doc',
      project: {
        id: process.env.NEXTBASE_CLOUD_PROJECT_ID,
      },
    })
    return
  }

  const body = {
    cacheKey: process.env.NEXTBASE_CLOUD_CACHE_KEY,
    filepath: doc.url,
    projectID: process.env.NEXTBASE_CLOUD_PROJECT_ID,
  }
  req.nextbase.logger.debug({
    filepath: doc.url,
    msg: 'Attempting to purge cache',
    operation,
    project: {
      id: process.env.NEXTBASE_CLOUD_PROJECT_ID,
    },
  })

  try {
    const purgeRes = await fetch(`${endpoint}/api/purge-cache`, {
      body: JSON.stringify({
        ...body,
      }),
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    req.nextbase.logger.debug({
      msg: 'Purge cache result',
      operation,
      statusCode: purgeRes.status,
    })
  } catch (err: unknown) {
    req.nextbase.logger.error({ body, err, msg: '/purge-cache call failed' })
  }
}
