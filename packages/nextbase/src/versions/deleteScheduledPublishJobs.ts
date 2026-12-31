import type { NextbaseRequest } from '../types/index.js'

import { type Nextbase } from '../index.js'
import { jobsCollectionSlug } from '../queues/config/collection.js'

type Args = {
  id?: number | string
  /**
   * Delete the scheduled publish jobs of many documents at once. Takes precedence over `id`.
   */
  ids?: (number | string)[]
  nextbase: Nextbase
  req?: NextbaseRequest
  slug: string
}

export const deleteScheduledPublishJobs = async ({
  id,
  slug,
  ids,
  nextbase,
  req,
}: Args): Promise<void> => {
  try {
    await nextbase.db.deleteMany({
      collection: jobsCollectionSlug,
      req,
      where: {
        and: [
          // only want to delete jobs have not run yet
          {
            completedAt: {
              exists: false,
            },
          },
          {
            processingUntil: {
              exists: false,
            },
          },
          ids
            ? {
                or: ids.map((id) => ({
                  'input.doc.value': {
                    equals: id,
                  },
                })),
              }
            : {
                'input.doc.value': {
                  equals: id,
                },
              },
          {
            'input.doc.relationTo': {
              equals: slug,
            },
          },
          // data.type narrows scheduled publish jobs in case of another job having input.doc.value
          {
            taskSlug: {
              equals: 'schedulePublish',
            },
          },
        ],
      },
    })
  } catch (err) {
    nextbase.logger.error({
      err,
      msg: ids
        ? `There was an error deleting scheduled publish jobs from the queue for ${ids.length} ${slug} documents.`
        : `There was an error deleting scheduled publish jobs from the queue for ${slug} document with ID ${id}.`,
    })
  }
}
