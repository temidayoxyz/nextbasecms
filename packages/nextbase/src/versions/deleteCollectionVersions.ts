import type { NextbaseRequest } from '../types/index.js'

import { type Nextbase } from '../index.js'

type Args = {
  id?: number | string
  /**
   * Delete the versions of many parent documents at once. Takes precedence over `id`.
   */
  ids?: (number | string)[]
  nextbase: Nextbase
  req?: NextbaseRequest
  slug: string
}

/**
 * Deletes every version belonging to one parent document, or to many at once via `ids`.
 *
 * @internal - this may break or be removed at any time. It is exported from the package root only
 * so that Nextbase 2.x `nextbase/versions` imports keep resolving, not as an API to build on.
 */
export const deleteCollectionVersions = async ({
  id,
  slug,
  ids,
  nextbase,
  req,
}: Args): Promise<void> => {
  try {
    await nextbase.db.deleteVersions({
      collection: slug,
      req,
      where: {
        parent: ids ? { in: ids } : { equals: id },
      },
    })
  } catch (err) {
    nextbase.logger.error({
      err,
      msg: ids
        ? `There was an error removing versions for ${ids.length} deleted ${slug} documents.`
        : `There was an error removing versions for the deleted ${slug} document with ID ${id}.`,
    })
  }
}
