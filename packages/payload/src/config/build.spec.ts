import { describe, expect, it, vi } from 'vitest'

vi.mock('./sanitize.js', () => ({
  sanitizeConfig: vi.fn((config: unknown) => config),
}))

import type { UploadTransformer } from '../uploads/transformers/types.js'
import type { Config, StorageAdapter } from './types.js'

import { buildConfig } from './build.js'
import { definePlugin } from './definePlugin.js'

const makeConfig = (overrides: Partial<Config> = {}): Config =>
  ({
    collections: [],
    secret: 'test',
    ...overrides,
  }) as Config

describe('buildConfig', () => {
  it('runs prerequisites first and preserves priority among ready plugins', async () => {
    const calls: string[] = []
    const register = ({
      slug,
      order = 0,
      requires = [],
    }: {
      order?: number
      requires?: string[]
      slug: string
    }) =>
      definePlugin({
        order,
        plugin: async ({ config }) => {
          calls.push(slug)
          return config
        },
        requires,
        slug,
      })()

    const plugins = [
      register({ order: -1, requires: ['media'], slug: 'gallery' }),
      register({ requires: ['storage'], slug: 'media' }),
      register({ slug: 'first' }),
      register({ slug: 'second' }),
      register({ order: 1, slug: 'storage' }),
    ]
    await buildConfig(makeConfig({ plugins }))
    expect(calls).toEqual(['first', 'second', 'storage', 'media', 'gallery'])
    expect(plugins[0]?.slug).toBe('gallery')
  })

  it.each([
    { dependencies: ['missing'], error: /missing/ },
    { dependencies: ['self'], error: /cycle/i },
    { dependencies: ['duplicate'], error: /ambiguous/i },
  ])(
    'rejects invalid dependencies before running any plugin ($dependencies)',
    async ({ dependencies, error }) => {
      const run = vi.fn((config: Config) => config)
      const duplicate = definePlugin({ plugin: ({ config }) => config, slug: 'duplicate' })
      const consumer = definePlugin({
        plugin: ({ config }) => config,
        requires: dependencies,
        slug: 'self',
      })
      await expect(
        buildConfig(makeConfig({ plugins: [run, duplicate(), duplicate(), consumer()] })),
      ).rejects.toThrow(error)
      expect(run).not.toHaveBeenCalled()
    },
  )

  it('should run transformer init between the plugins loop and the storage adapter init loop', async () => {
    const callOrder: string[] = []

    const plugin = vi.fn(async (config: Config) => {
      callOrder.push('plugin')
      return config
    })

    const transformer: UploadTransformer = {
      init: vi.fn(async (config: Config) => {
        callOrder.push('transformer-init')
        return config
      }),
      mimeTypes: ['image/*'],
      slug: 'test-transformer',
    }

    const storageAdapter: StorageAdapter = {
      init: vi.fn(async (config: Config) => {
        callOrder.push('storage-init')
        return config
      }),
    } as unknown as StorageAdapter

    await buildConfig(
      makeConfig({
        plugins: [plugin],
        storage: [storageAdapter],
        upload: { transformers: [transformer] },
      }),
    )

    expect(callOrder).toEqual(['plugin', 'transformer-init', 'storage-init'])
  })

  it('should re-validate transformer slug uniqueness after init mutates the transformers list', async () => {
    const transformerA: UploadTransformer = { mimeTypes: ['image/*'], slug: 'a' }

    const transformerB: UploadTransformer = {
      init: vi.fn((config: Config) => ({
        ...config,
        upload: {
          ...config.upload,
          transformers: [transformerA, { ...transformerA }],
        },
      })),
      mimeTypes: ['image/*'],
      slug: 'b',
    }

    await expect(
      buildConfig(makeConfig({ upload: { transformers: [transformerA, transformerB] } })),
    ).rejects.toThrow(/duplicate/i)
  })

  it('should reject a config still using the removed top-level sharp option', async () => {
    await expect(buildConfig({ ...makeConfig(), sharp: {} } as unknown as Config)).rejects.toThrow(
      /sharp/i,
    )
  })

  it('should reject removed Sharp settings a plugin adds, before any transformer init runs', async () => {
    const transformer: UploadTransformer = {
      init: vi.fn((config: Config) => config),
      mimeTypes: ['image/*'],
      slug: 'test-transformer',
    }

    const plugin = (config: Config): Config => ({
      ...config,
      collections: [
        { slug: 'media', fields: [], upload: { resizeOptions: { width: 100 } } },
      ] as unknown as Config['collections'],
    })

    await expect(
      buildConfig(makeConfig({ plugins: [plugin], upload: { transformers: [transformer] } })),
    ).rejects.toThrow(/resizeOptions/)
    expect(transformer.init).not.toHaveBeenCalled()
  })
})
