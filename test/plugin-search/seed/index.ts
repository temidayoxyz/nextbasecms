import type { Nextbase, NextbaseRequest } from 'nextbase'

export const seed = async (nextbase: Nextbase): Promise<boolean> => {
  nextbase.logger.info('Seeding data...')
  const req = {} as NextbaseRequest

  try {
    await nextbase.create({
      collection: 'users',
      data: {
        email: 'demo@nextbasecms.com',
        password: 'demo',
      },
      req,
      overrideAccess: true,
    })

    return true
  } catch (err) {
    console.error(err)
    return false
  }
}
