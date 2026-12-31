import type { DeleteFromSearch } from '../../types.js'

export const deleteFromSearch: DeleteFromSearch =
  (pluginConfig) =>
  async ({ id, collection, req: { nextbase }, req }) => {
    const searchSlug = pluginConfig?.searchOverrides?.slug || 'search'

    try {
      await nextbase.delete({
        collection: searchSlug,
        depth: 0,
        overrideAccess: true,
        req,
        where: {
          'doc.relationTo': {
            equals: collection.slug,
          },
          'doc.value': {
            equals: id,
          },
        },
      })
    } catch (err: unknown) {
      nextbase.logger.error({
        err,
        msg: `Error deleting ${searchSlug} doc.`,
      })
    }
  }
