import { execSync } from 'child_process'
import { existsSync, readFileSync, rmSync } from 'fs'
import path from 'path'
import { type BlocksField, generateFrontendURL, getNextbase } from 'nextbase'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { buildConfigWithDefaults } from '../buildConfigWithDefaults.js'
import { testFilePath } from './testFilePath.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

test.suite('Config', { config: './config.ts' }, () => {
  test.describe('nextbase config', () => {
    test('allows a custom field at the config root', ({ nextbase }) => {
      const { config } = nextbase
      expect(config.custom).toEqual({
        name: 'Customer portal',
      })
    })

    test('allows a custom field in the root endpoints', ({ nextbase }) => {
      const endpoints = nextbase.config.endpoints
      const customEndpoint = endpoints?.find((endpoint) => endpoint.path === '/config')

      expect(customEndpoint?.custom).toEqual({
        description: 'Get the sanitized nextbase config',
      })
    })

    test('should allow multiple getNextbase calls using different configs in same process', async () => {
      const nextbase2 = await getNextbase({
        key: 'nextbase2',
        config: await buildConfigWithDefaults({
          suite: 'config-nextbase2',
          config: {
            collections: [
              {
                slug: 'nextbase2',
                fields: [{ name: 'title2', type: 'text' }],
                versions: false,
              },
            ],
          },
        }),
      })

      // Use nextbase2 instance before creating nextbase3 instance, as we share the same db connection => each instance
      // creation will reset the db schema.
      const result2: any = await nextbase2.create({
        collection: 'nextbase2',
        overrideAccess: true,
        data: {
          title2: 'Nextbase 2',
        },
      } as any)

      expect(result2.title2).toBe('Nextbase 2')

      const nextbase3 = await getNextbase({
        key: 'nextbase3',
        config: await buildConfigWithDefaults({
          suite: 'config-nextbase3',
          config: {
            collections: [
              {
                slug: 'nextbase3',
                fields: [{ name: 'title3', type: 'text' }],
                versions: false,
              },
            ],
          },
        }),
      })

      // If nextbase was still incorrectly cached, this would fail, as the old nextbase config would still be used
      const result3: any = await nextbase3.create({
        collection: 'nextbase3',
        overrideAccess: true,
        data: {
          title3: 'Nextbase 3',
        },
      } as any)

      expect(result3.title3).toBe('Nextbase 3')

      await nextbase2.destroy()
      await nextbase3.destroy()
    })
  })

  test.describe('collection config', () => {
    test('allows a custom field in collections', ({ nextbase }) => {
      const [collection] = nextbase.config.collections
      expect(collection.custom).toEqual({
        externalLink: 'https://foo.bar',
      })
    })

    test('allows a custom field in collection endpoints', ({ nextbase }) => {
      const [collection] = nextbase.config.collections
      const [endpoint] = collection.endpoints || []

      expect(endpoint.custom).toEqual({
        examples: [{ type: 'response', value: { message: 'hi' } }],
      })
    })

    test('allows a custom field in collection fields', ({ nextbase }) => {
      const [collection] = nextbase.config.collections
      const [field] = collection.fields

      expect(field.custom).toEqual({
        description: 'The title of this page',
      })
    })

    test('allows a custom field in blocks in collection fields', ({ nextbase }) => {
      const [collection] = nextbase.config.collections
      const [, blocksField] = collection.fields

      expect((blocksField as BlocksField).blocks[0].custom).toEqual({
        description: 'The blockOne of this page',
      })
    })

    test('properly merges collection.labels with defaults', ({ nextbase }) => {
      const [collection] = nextbase.config.collections
      expect(collection?.labels).toEqual({ plural: 'Pages', singular: 'Page' })
    })

    test('should generate the frontend URL of a document', async ({ nextbase }) => {
      expect(
        await generateFrontendURL({ collection: 'pages', doc: { title: 'hello' }, nextbase }),
      ).toBe('/pages/hello')
      expect(await generateFrontendURL({ collection: 'pages', doc: {}, nextbase })).toBeNull()
      expect(await generateFrontendURL({ collection: 'users', doc: {}, nextbase })).toBeNull()
    })
  })

  test.describe('global config', () => {
    test('allows a custom field in globals', ({ nextbase }) => {
      const [global] = nextbase.config.globals
      expect(global.custom).toEqual({ foo: 'bar' })
    })

    test('allows a custom field in global endpoints', ({ nextbase }) => {
      const [global] = nextbase.config.globals
      const [endpoint] = global.endpoints || []

      expect(endpoint.custom).toEqual({ params: [{ name: 'name', type: 'string', in: 'query' }] })
    })

    test('allows a custom field in global fields', ({ nextbase }) => {
      const [global] = nextbase.config.globals
      const [field] = global.fields

      expect(field.custom).toEqual({
        description: 'The title of my global',
      })
    })

    test('should generate the frontend URL of a global', async ({ nextbase }) => {
      expect(await generateFrontendURL({ doc: {}, global: 'my-global', nextbase })).toBe(
        'https://my-website.com/',
      )
    })
  })

  test.describe('cors config', () => {
    test('includes a custom header in Access-Control-Allow-Headers', async ({ restClient }) => {
      const response = await restClient.GET(`/pages`)
      expect(response.headers.get('Access-Control-Allow-Headers')).toContain('x-custom-header')
    })
  })

  test.describe('bin config', () => {
    const executeCLI = (command: string) => {
      execSync(`pnpm tsx "${path.resolve(dirname, 'bin.ts')}" ${command}`, {
        env: {
          ...process.env,
          NEXTBASE_CONFIG_PATH: path.resolve(dirname, 'config.ts'),
          NEXTBASE_DROP_DATABASE: 'false',
        },
        stdio: 'inherit',
        cwd: path.resolve(dirname, '../..'), // from root
      })
    }

    const deleteTestFile = () => {
      if (existsSync(testFilePath)) {
        rmSync(testFilePath)
      }
    }

    test.skip('should execute a custom script', () => {
      deleteTestFile()
      executeCLI('start-server')
      expect(JSON.parse(readFileSync(testFilePath, 'utf-8')).docs).toHaveLength(1)
      deleteTestFile()
    })
  })
})
