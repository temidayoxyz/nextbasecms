import type { BeforeSync, DocToSync } from '@nextbasecms/plugin-search/types'

export const beforeSyncWithSearch: BeforeSync = async ({ req, originalDoc, searchDoc }) => {
  const { slug, categories, title, meta } = originalDoc

  const modifiedDoc: DocToSync = {
    ...searchDoc,
    slug,
    meta: {
      ...meta,
      title: meta?.title || title,
      image: meta?.image?.id || meta?.image,
      description: meta?.description,
    },
    categories: [],
  }

  if (categories && Array.isArray(categories) && categories.length > 0) {
    const ids = new Set<string | number>()
    for (const category of categories) {
      if (typeof category === 'string' || typeof category === 'number') ids.add(category)
    }

    const titles = new Map<string, string>()
    if (ids.size) {
      const { docs } = await req.nextbase.find({
        collection: 'categories',
        depth: 0,
        pagination: false,
        select: { title: true },
        req,
        user: req.user,
        overrideAccess: false,
        where: { id: { in: [...ids] } },
      })
      for (const doc of docs) titles.set(String(doc.id), doc.title)
    }

    // Database result order can differ from the editor's relationship order.
    modifiedDoc.categories = categories.flatMap((category) => {
      const id = typeof category === 'object' ? category?.id : category
      if (id == null) return []
      const categoryID = String(id)
      const title = typeof category === 'object' ? category.title : titles.get(categoryID)
      return title ? [{ relationTo: 'categories', categoryID, title }] : []
    })
  }

  return modifiedDoc
}
