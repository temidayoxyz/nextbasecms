import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import type { ReaderPluginOptions } from './config.js'

import { test } from '../__helpers/int/vitest.js'
import { pagesSlug } from './config.js'

test.suite('Collections - Plugins', { config: './config.ts' }, () => {
  test('created pages collection', async ({ nextbase }) => {
    const { id } = await nextbase.create({
      collection: pagesSlug,
      data: {
        title: 'Test Page',
      },
      overrideAccess: true,
    })

    expect(id).toBeDefined()
  })

  test.describe('plugin order, slug, and options', () => {
    test('should execute plugins sorted by order regardless of array position', ({ nextbase }) => {
      // The reader (order 10) is listed BEFORE the writer (order 1) in the array,
      // but order sorting ensures the writer runs first.
      expect(nextbase.config.custom?.readerSawValue).toBe('written-by-low-priority')
    })

    test('should allow plugins to find each other by slug', ({ nextbase }) => {
      const reader = nextbase.config.plugins?.find((p) => p.slug === 'priority-reader')
      const writer = nextbase.config.plugins?.find((p) => p.slug === 'priority-writer')

      expect(reader).toBeDefined()
      expect(writer).toBeDefined()
    })

    test('should allow a plugin to mutate another plugin options via slug', ({ nextbase }) => {
      // The writer (runs first) finds the reader by slug and pushes into its options.items.
      // The reader (runs second) sees both the user-provided and injected items.
      const items = nextbase.config.custom?.readerItems as string[]

      expect(items).toContain('user-provided')
      expect(items).toContain('injected-by-writer')
    })

    test('should let a plugin replace the options of a plugin registered without options', ({
      nextbase,
    }) => {
      expect(nextbase.config.custom?.optionalSettingsItems).toEqual(['set-by-writer'])
    })

    test('should expose typed options on plugins found by slug', ({ nextbase }) => {
      const reader = nextbase.config.plugins?.find((p) => p.slug === 'priority-reader')

      expect(reader).toBeDefined()
      const items = reader!.options as ReaderPluginOptions
      expect(Array.isArray(items.items)).toBe(true)
      expect(items.items.length).toBeGreaterThan(0)
    })
  })
})
