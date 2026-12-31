import { createServerFn } from '@tanstack/react-start'

export const getLivePreviewDoc = createServerFn({ method: 'GET' })
  .validator((data: { collection: string; slug: string }) => data)
  .handler(async ({ data: { slug, collection } }) => {
    const config = (await import('@nextbase-config')).default
    const { getNextbase } = await import('nextbase')
    const nextbase = await getNextbase({ config })

    try {
      const { docs } = await nextbase.find({
        collection,
        depth: 2,
        draft: true,
        overrideAccess: true,
        trash: true,
        where: { slug: { equals: slug } },
      })

      return docs[0] ?? null
    } catch {
      return null
    }
  })
