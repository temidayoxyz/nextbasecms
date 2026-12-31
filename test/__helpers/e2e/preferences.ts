import type { UntypedNextbaseTypes, User } from 'nextbase'

import { NextbaseTestSDK } from '../shared/sdk/index.js'

/**
 * Preferences live in a collection every config has, so these helpers accept any suite's
 * NextbaseTestSDK and talk to the same server without the suite's types.
 */
type AnyNextbaseTestSDK = Pick<NextbaseTestSDK<UntypedNextbaseTypes>, 'serverURL'>

const untyped = ({ serverURL }: AnyNextbaseTestSDK) =>
  new NextbaseTestSDK<UntypedNextbaseTypes>({ serverURL })

export const upsertPreferences = async ({
  key,
  nextbase,
  user,
  value,
}: {
  key: string
  nextbase: AnyNextbaseTestSDK
  user: User
  value: unknown
}) => {
  try {
    const untypedNextbase = untyped(nextbase)
    const { docs } = await untypedNextbase.find({
      collection: 'nextbase-preferences',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: {
        and: [
          { key: { equals: key } },
          { 'user.value': { equals: user.id } },
          { 'user.relationTo': { equals: user.collection } },
        ],
      },
    })
    const prefs = docs[0]
    const userRelationship = { relationTo: user.collection, value: user.id }

    if (!prefs) {
      return await untypedNextbase.create({
        collection: 'nextbase-preferences',
        data: { key, user: userRelationship, value },
        depth: 0,
        overrideAccess: true,
      })
    }

    const newValue =
      typeof value === 'object' && value !== null && typeof prefs.value === 'object'
        ? { ...prefs.value, ...value }
        : value

    return await untypedNextbase.update({
      id: prefs.id,
      collection: 'nextbase-preferences',
      data: { key, user: userRelationship, value: newValue },
      overrideAccess: true,
    })
  } catch (e) {
    console.error('Error upserting prefs', e)
  }
}

export const deletePreferences = async ({
  key,
  nextbase,
  user,
}: {
  key: string
  nextbase: AnyNextbaseTestSDK
  user: User
}): Promise<void> => {
  try {
    await untyped(nextbase).delete({
      collection: 'nextbase-preferences',
      overrideAccess: true,
      where: {
        and: [
          { key: { equals: key } },
          { 'user.value': { equals: user.id } },
          { 'user.relationTo': { equals: user.collection } },
        ],
      },
    })
  } catch (e) {
    console.error('Error deleting prefs', e)
  }
}
