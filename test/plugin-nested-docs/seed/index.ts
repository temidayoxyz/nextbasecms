import type { Nextbase } from 'nextbase'

export const seed = async (nextbase: Nextbase): Promise<boolean> => {
  nextbase.logger.info('Seeding data...')

  try {
    await nextbase.create({
      collection: 'users',
      data: {
        email: 'demo@nextbasecms.com',
        password: 'demo',
      },
      overrideAccess: true,
    })

    const { id: parentID } = await nextbase.create({
      collection: 'pages',
      data: {
        slug: 'parent-page',
        title: 'Parent page',
        _status: 'published',
      },
      overrideAccess: true,
    })

    const { id: childID } = await nextbase.create({
      collection: 'pages',
      data: {
        parent: parentID,
        slug: 'child-page',
        title: 'Child page',
        _status: 'published',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'pages',
      data: {
        parent: childID,
        slug: 'grandchild-page',
        title: 'Grandchild page',
        _status: 'published',
      },
      overrideAccess: true,
    })

    await nextbase.create({
      collection: 'pages',
      data: {
        slug: 'sister-page',
        title: 'Sister page',
        _status: 'published',
      },
      overrideAccess: true,
    })
    return true
  } catch (err) {
    console.error(err)
    return false
  }
}
