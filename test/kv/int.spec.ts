import type { KVAdapterResult, Nextbase } from 'nextbase'

import { RedisKVAdapter, redisKVAdapter } from '@nextbasecms/kv-redis'
import { inMemoryKVAdapter } from 'nextbase'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'

test.suite('KV Adapters', { config: './config.ts' }, () => {
  const testKVAdapter = async (nextbase: Nextbase, adapter?: KVAdapterResult) => {
    if (adapter) {
      nextbase.kv = adapter.init({ nextbase })
    }

    await nextbase.kv.set('my-key-1', { userID: 1 })
    await nextbase.kv.set('my-key-2', { userID: 2 })

    expect(await nextbase.kv.get('my-key-1')).toStrictEqual({ userID: 1 })
    expect(await nextbase.kv.get('my-key-2')).toStrictEqual({ userID: 2 })
    expect(await nextbase.kv.get('my-key-3')).toBeNull()

    expect(await nextbase.kv.has('my-key-1')).toBeTruthy()
    expect(await nextbase.kv.has('my-key-2')).toBeTruthy()
    expect(await nextbase.kv.has('my-key-3')).toBeFalsy()

    let keys = await nextbase.kv.keys()
    expect(keys).toHaveLength(2)
    expect(keys).toContain('my-key-1')
    expect(keys).toContain('my-key-2')

    await nextbase.kv.set('my-key-1', { userID: 10 })
    expect(await nextbase.kv.get('my-key-1')).toStrictEqual({ userID: 10 })

    await nextbase.kv.delete('my-key-1')
    expect(await nextbase.kv.get('my-key-1')).toBeNull()
    expect(await nextbase.kv.has('my-key-1')).toBeFalsy()
    keys = await nextbase.kv.keys()
    expect(keys).toHaveLength(1)
    expect(keys).toContain('my-key-2')

    await nextbase.kv.clear()
    expect(await nextbase.kv.get('my-key-2')).toBeNull()
    expect(await nextbase.kv.has('my-key-2')).toBeFalsy()
    keys = await nextbase.kv.keys()
    expect(keys).toHaveLength(0)

    if (nextbase.kv instanceof RedisKVAdapter) {
      await nextbase.kv.redisClient.quit()
    }

    return true
  }

  test('should not inject authorship fields into the internal KV collection', ({ nextbase }) => {
    const fields = nextbase.collections['nextbase-kv'].config.fields
    const names = fields.filter((f) => 'name' in f).map((f) => (f as { name: string }).name)

    expect(names).not.toContain('createdBy')
    expect(names).not.toContain('updatedBy')
  })

  test('databaseKVAdapter', async ({ nextbase }) => {
    // default
    expect(await testKVAdapter(nextbase)).toBeTruthy()
  })

  test('inMemoryKVAdapter', async ({ nextbase }) => {
    expect(await testKVAdapter(nextbase, inMemoryKVAdapter())).toBeTruthy()
  })

  test('redisKVAdapter', async ({ nextbase }) => {
    expect(await testKVAdapter(nextbase, redisKVAdapter())).toBeTruthy()
  })
})
