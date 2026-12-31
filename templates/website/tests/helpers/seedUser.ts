import { getNextbase } from 'nextbase'
import config from '../../src/nextbase.config.js'

export const testUser = {
  email: 'dev@nextbase.test',
  password: 'test',
}

/**
 * Seeds a test user for e2e admin tests.
 */
export async function seedTestUser(): Promise<void> {
  const nextbase = await getNextbase({ config })

  // Delete existing test user if any
  await nextbase.delete({
    collection: 'users',
    where: {
      email: {
        equals: testUser.email,
      },
    },
    overrideAccess: true,
  })

  // Create fresh test user
  await nextbase.create({
    collection: 'users',
    data: testUser,
    overrideAccess: true,
  })
}

/**
 * Cleans up test user after tests
 */
export async function cleanupTestUser(): Promise<void> {
  const nextbase = await getNextbase({ config })

  await nextbase.delete({
    collection: 'users',
    where: {
      email: {
        equals: testUser.email,
      },
    },
    overrideAccess: true,
  })
}
