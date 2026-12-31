import type { Nextbase } from 'nextbase'

export const seed = async (nextbase: Nextbase): Promise<void> => {
  await nextbase.create({
    collection: 'pages',
    data: { title: 'Seeded page' },
    overrideAccess: true,
  } as never)

  const fileData = Buffer.from('Seeded media')

  await nextbase.create({
    collection: 'media',
    data: { title: 'Seeded media' },
    file: {
      name: 'seed.txt',
      data: fileData,
      mimetype: 'text/plain',
      size: fileData.length,
    },
    overrideAccess: true,
  } as never)

  await nextbase.updateGlobal({
    slug: 'settings',
    data: { title: 'Seeded settings' },
    overrideAccess: true,
  } as never)
}
