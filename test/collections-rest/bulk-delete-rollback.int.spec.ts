import { expect, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { postsSlug } from './config.js'

test.suite('Collections REST - bulk delete rollback', { config: './config.ts' }, () => {
  test.skipIf(
    process.env.NEXTBASE_DATABASE === 'cosmosdb' || process.env.NEXTBASE_DATABASE === 'documentdb',
  )('should roll back when the batched deleteMany fails', async ({ nextbase }) => {
    const title = 'bulk-delete-failure'

    await nextbase.create({
      collection: postsSlug,
      data: { title },
      overrideAccess: true,
    })
    await nextbase.create({
      collection: postsSlug,
      data: { title },
      overrideAccess: true,
    })

    const originalDeleteMany = nextbase.db.deleteMany.bind(nextbase.db)
    const deleteManySpy = vi.spyOn(nextbase.db, 'deleteMany').mockImplementation(async (args) => {
      if (args.collection === postsSlug) {
        throw new Error('database connection lost')
      }

      return originalDeleteMany(args)
    })
    const beginSpy = vi.spyOn(nextbase.db, 'beginTransaction')
    const commitSpy = vi.spyOn(nextbase.db, 'commitTransaction')
    const rollbackSpy = vi.spyOn(nextbase.db, 'rollbackTransaction')

    const result = await nextbase.delete({
      collection: postsSlug,
      where: { title: { equals: title } },
      overrideAccess: true,
    })

    const deletedCollections = deleteManySpy.mock.calls.map(([args]) => args.collection)
    const transactionID = await beginSpy.mock.results[0]?.value
    const commitCalls = commitSpy.mock.calls.length
    const rollbackCalls = rollbackSpy.mock.calls.length

    deleteManySpy.mockRestore()
    beginSpy.mockRestore()
    commitSpy.mockRestore()
    rollbackSpy.mockRestore()

    expect(result.docs).toHaveLength(0)
    expect(result.errors).toHaveLength(2)
    expect(result.errors.every(({ message }) => message.startsWith('Bulk delete failed'))).toBe(
      true,
    )
    expect(commitCalls).toBe(0)
    expect(rollbackCalls).toBe(transactionID ? 1 : 0)
    expect(deletedCollections).not.toContain('nextbase-preferences')

    const remainingDocs = await nextbase.find({
      collection: postsSlug,
      where: { title: { equals: title } },
      overrideAccess: true,
    })

    expect(remainingDocs.docs).toHaveLength(2)
  })
})
