import type { Config, InitOptions } from './config/types.js'
import type { BaseDatabaseAdapter } from './database/types.js'

import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { buildConfig } from './config/build.js'
import { getNextbase, reload } from './index.js'

describe('getNextbase initialization', () => {
  const cacheKeys = new Set<string>()

  beforeEach(() => {
    vi.stubEnv('NEXTBASE_DISABLE_DEPENDENCY_CHECKER', 'true')
  })

  afterEach(() => {
    const cache = (global as typeof global & { _nextbase: Map<string, unknown> })._nextbase

    for (const key of cacheKeys) {
      cache.delete(key)
    }

    cacheKeys.clear()
    vi.unstubAllEnvs()
  })

  const createOptions = async (localAPI?: Config['localAPI']) => {
    const key = randomUUID()
    const connect = vi
      .fn<NonNullable<BaseDatabaseAdapter['connect']>>()
      .mockResolvedValue(undefined)
    const onInit = vi.fn<NonNullable<Config['onInit']>>()
    const dbInit = vi
      .fn()
      .mockImplementation(() => ({ connect, name: 'test' }) as BaseDatabaseAdapter)

    cacheKeys.add(key)

    const options: InitOptions & { key: string } = {
      config: await buildConfig({
        admin: { disable: true, importMap: { autoGenerate: false } },
        collections: [],
        db: { defaultIDType: 'text', init: dbInit },
        localAPI,
        logger: { options: { level: 'silent' } },
        onInit,
        secret: 'test-secret',
        telemetry: false,
        typescript: { autoGenerate: false },
      }),
      key,
    }

    return { connect, dbInit, onInit, options }
  }

  it('should register Local API methods before the database and onInit', async () => {
    const latestPost = vi.fn()
    const { dbInit, onInit, options } = await createOptions([
      async ({ nextbase }) => {
        expect(dbInit).not.toHaveBeenCalled()
        await Promise.resolve()
        Object.assign(nextbase, { latestPost })
      },
      ({ nextbase }) => {
        expect(nextbase).toHaveProperty('latestPost', latestPost)
      },
    ])
    onInit.mockImplementation((nextbase) => {
      expect(nextbase).toHaveProperty('latestPost', latestPost)
    })

    const nextbase = await getNextbase(options)

    expect(onInit).toHaveBeenCalledExactlyOnceWith(nextbase)
  })

  it('should apply the current Local API on startup and reload with onInit disabled', async () => {
    const { onInit, options } = await createOptions([
      ({ nextbase }) => {
        Object.assign(nextbase, { greeting: () => 'Hello' })
      },
    ])
    const nextbase = await getNextbase({ ...options, disableOnInit: true })
    expect(nextbase).toHaveProperty('greeting', expect.any(Function))
    const greeting = () => 'Bonjour'
    const { options: updated } = await createOptions([
      ({ nextbase }) => {
        Object.assign(nextbase, { greeting })
      },
    ])

    await reload(await updated.config, nextbase, true)

    expect(nextbase).toHaveProperty('greeting', greeting)
    expect(onInit).not.toHaveBeenCalled()
  })

  it('should run onInit after retrying a failed database connection', async () => {
    const { connect, onInit, options } = await createOptions()
    const initError = new Error('Database unavailable')
    const optionsOnInit = vi.fn<NonNullable<InitOptions['onInit']>>()

    options.onInit = optionsOnInit
    connect.mockRejectedValueOnce(initError)

    await expect(getNextbase(options)).rejects.toBe(initError)
    expect(initError).toHaveProperty('nextbaseInitError', true)
    expect(onInit).not.toHaveBeenCalled()
    expect(optionsOnInit).not.toHaveBeenCalled()

    const nextbase = await getNextbase(options)

    expect(onInit).toHaveBeenCalledExactlyOnceWith(nextbase)
    expect(optionsOnInit).toHaveBeenCalledExactlyOnceWith(nextbase)
    expect(await getNextbase(options)).toBe(nextbase)
    expect(connect).toHaveBeenCalledTimes(2)
    expect(onInit).toHaveBeenCalledTimes(1)
    expect(optionsOnInit).toHaveBeenCalledTimes(1)
  })

  it('should run onInit for concurrent callers sharing an options object', async () => {
    const { dbInit, onInit, options } = await createOptions()
    const [firstNextbase, secondNextbase] = await Promise.all([
      getNextbase(options),
      getNextbase(options),
    ])

    expect(firstNextbase).toBe(secondNextbase)
    expect(dbInit).toHaveBeenCalledTimes(1)
    expect(onInit).toHaveBeenCalledExactlyOnceWith(firstNextbase)
    expect(await getNextbase(options)).toBe(firstNextbase)
    expect(onInit).toHaveBeenCalledTimes(1)
    expect(options).not.toHaveProperty('disableOnInit')
  })

  it('should respect explicit disableOnInit when retrying initialization', async () => {
    const { connect, onInit, options } = await createOptions()
    const optionsOnInit = vi.fn<NonNullable<InitOptions['onInit']>>()

    options.disableOnInit = true
    options.onInit = optionsOnInit
    connect.mockRejectedValueOnce(new Error('Database unavailable'))

    await expect(getNextbase(options)).rejects.toThrow('Database unavailable')
    await getNextbase(options)

    expect(connect).toHaveBeenCalledTimes(2)
    expect(onInit).not.toHaveBeenCalled()
    expect(optionsOnInit).not.toHaveBeenCalled()
    expect(options.disableOnInit).toBe(true)
  })
})
