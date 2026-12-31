import type { Nextbase, SanitizedConfig } from 'nextbase'

import path from 'node:path'
import { getNextbase } from 'nextbase'
import { expect, test as vitestTest } from 'vitest'

import type { DatabaseAdapterType } from '../../dbAdapters.js'

import { getCurrentDatabaseAdapter } from '../../dbAdapters.js'
import { resetAndSeed } from '../shared/clearAndSeed/resetAndSeed.js'
import { getTestDataConfig } from '../shared/clearAndSeed/testDataConfig.js'
import { getSDK } from '../shared/getSDK.js'
import { mongooseList } from '../shared/isMongoose.js'
import { RESTClient } from '../shared/RESTClient.js'
import { runCLICommand } from '../shared/runCLICommand.js'

type TestOptions = {
  /** Limits the test or suite to the selected database adapters. */
  db?: 'all' | 'drizzle' | 'mongo' | ((adapterType: DatabaseAdapterType) => boolean)
}

type TestSuiteOptions = {
  config?: string
  cron?: boolean
  /**
   * Set to false for suites that manage their own test isolation. The fixture resets and seeds once
   * before the file's tests, then shares the database state and REST client between those tests.
   */
  resetBetweenTests?: boolean
} & TestOptions

type IntegrationFixtures = {
  $file: {
    config: SanitizedConfig
    configPath: null | string
    /** Raw file-scoped instance for suite hooks. Tests should use `nextbase`. */
    nextbaseInstance: Nextbase
    resetBetweenTests: boolean
    /** Config supplied to `test.suite`, imported automatically before file hooks run. */
    resolvedConfig: null | SanitizedConfig
    /** Raw file-scoped REST client for suites that intentionally share state across tests. */
    restClientInstance: RESTClient
    /** Prepares shared test data once for suites that disable resets between tests. */
    seedAtStart: void
    testCron: boolean
    testDir: string
  }
  $test: {
    cli: (input: Parameters<typeof runCLICommand>[0]) => ReturnType<typeof runCLICommand>
    nextbase: Nextbase
    restClient: RESTClient
    sdk: ReturnType<typeof getSDK>
  }
}

// Keep all fixtures in one extension so Vitest can trace test calls back to their source lines.
const testWithFixtures = vitestTest.extend<IntegrationFixtures>({
  cli: async ({ configPath, nextbase, skip, testDir }, use) => {
    // The child CLI process can't reach the in-memory D1 database, which only exists in this process.
    if (process.env.NEXTBASE_DATABASE === 'd1') {
      skip('CLI commands run in a child process without access to the D1 binding')
    }

    // Resolving this dependency initializes Nextbase and resets and seeds the database first.
    void nextbase

    const previousDropDatabase = process.env.NEXTBASE_DROP_DATABASE

    if (previousDropDatabase !== 'true') {
      throw new Error('The CLI fixture expected NEXTBASE_DROP_DATABASE to be true before setup.')
    }

    // The parent Nextbase instance already prepared the database. The child CLI process must reuse it.
    process.env.NEXTBASE_DROP_DATABASE = 'false'

    try {
      if (configPath === null) {
        throw new Error(
          "This integration test requires Nextbase. Pass its config path to test.suite('Name', { config: './config.ts' }, ...).",
        )
      }

      await use((input) =>
        runCLICommand(input, {
          configPath,
          cwd: testDir,
        }),
      )
    } finally {
      process.env.NEXTBASE_DROP_DATABASE = previousDropDatabase
    }
  },
  config: [
    async ({ resolvedConfig }, use) => {
      if (resolvedConfig === null) {
        throw new Error(
          "This integration test requires Nextbase. Pass its config path to test.suite('Name', { config: './config.ts' }, ...).",
        )
      }

      await use(resolvedConfig)
    },
    { scope: 'file' },
  ],
  configPath: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(null)
    },
    { scope: 'file' },
  ],
  nextbase: async ({ nextbaseInstance, resetBetweenTests }, use) => {
    if (resetBetweenTests) {
      const testDataConfig = getTestDataConfig(nextbaseInstance.config)

      if (!testDataConfig) {
        throw new Error('Test suite metadata was not registered by buildConfigWithDefaults.')
      }

      await resetAndSeed({ nextbase: nextbaseInstance, ...testDataConfig })
    }
    await use(nextbaseInstance)
  },
  nextbaseInstance: [
    async ({ config, testCron }, use) => {
      const nextbase = await getNextbase({ config, cron: testCron })

      try {
        await use(nextbase)
      } finally {
        await nextbase.destroy()
      }
    },
    { scope: 'file' },
  ],
  resetBetweenTests: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(true)
    },
    { scope: 'file' },
  ],
  resolvedConfig: [
    async ({ configPath }, use) => {
      if (configPath === null) {
        await use(null)
        return
      }

      const { default: config } = (await import(configPath)) as {
        default: Promise<SanitizedConfig> | SanitizedConfig
      }

      await use(await config)
    },
    { auto: true, scope: 'file' },
  ],
  restClient: async ({ nextbase, resetBetweenTests, restClientInstance }, use) => {
    await use(resetBetweenTests ? new RESTClient(nextbase.config) : restClientInstance)
  },
  restClientInstance: [
    async ({ nextbaseInstance }, use) => {
      await use(new RESTClient(nextbaseInstance.config))
    },
    { scope: 'file' },
  ],
  sdk: async ({ nextbase }, use) => {
    await use(getSDK(nextbase.config))
  },
  seedAtStart: [
    // Overridden by test.suite only when a suite disables resets between tests.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(undefined)
    },
    { auto: true, scope: 'file' },
  ],
  testCron: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(true)
    },
    { scope: 'file' },
  ],
  testDir: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await use(getTestDirectory())
    },
    { scope: 'file' },
  ],
})

/**
 * Integration test API with Nextbase's shared lifecycle and database filtering.
 *
 * Nextbase-backed test files supply their config to one root `test.suite`. The config module is
 * imported once before file hooks run. Nextbase is initialized lazily, once per file, and destroyed
 * afterward. Before every test that uses Nextbase, REST, or the SDK, the database and upload
 * directories are reset and the suite's optional seed function is run. REST and SDK clients are
 * recreated per test. Suites that already manage their own isolation can set `resetBetweenTests` to
 * false to reset and seed once, then share their database state and REST client. Standalone
 * integration tests use `test.suite('Name', {}, ...)` and do not initialize Nextbase.
 *
 * @example
 * test.suite('Posts', { config: './config.ts' }, () => {
 *   test('reads posts', async ({ nextbase }) => {
 *     await nextbase.find({ collection: 'posts' })
 *   })
 * })
 */
export const test = Object.assign(testWithFixtures, {
  // A single name-first call prevents static discovery from treating the options as another test.
  options: Object.assign(
    (
      name: string,
      options: TestOptions,
      testFunction: NonNullable<Parameters<typeof testWithFixtures>[2]>,
      timeout?: number,
    ) => testWithFixtures.runIf(matchesDatabase(options))(name, testFunction, timeout),
    {
      describe: (
        name: string,
        options: TestOptions,
        factory: NonNullable<Parameters<typeof testWithFixtures.describe>[2]>,
      ) => testWithFixtures.describe.runIf(matchesDatabase(options))(name, factory),
    },
  ),
  // The name must come first so Vitest's static discovery builds the correct test hierarchy.
  suite(
    this: typeof testWithFixtures,
    name: string,
    { config, cron = true, db, resetBetweenTests = true }: TestSuiteOptions,
    factory: NonNullable<Parameters<typeof testWithFixtures.describe>[2]>,
  ) {
    this.override('configPath', config ? path.resolve(getTestDirectory(), config) : null)
    this.override('resetBetweenTests', resetBetweenTests)
    this.override('testCron', cron)

    if (!resetBetweenTests) {
      this.override('seedAtStart', async ({ nextbaseInstance: nextbase }) => {
        const testDataConfig = getTestDataConfig(nextbase.config)

        if (!testDataConfig) {
          throw new Error('Test suite metadata was not registered by buildConfigWithDefaults.')
        }

        // This state is used for the whole file, so there is no later reset to restore it into.
        // Skip creating a snapshot that would never be read.
        await resetAndSeed({ alwaysSeed: true, nextbase, ...testDataConfig })
      })
    }

    return this.describe.runIf(matchesDatabase({ db }))(name, factory)
  },
})

export const it = test

const getTestDirectory = (): string => {
  const testPath = expect.getState().testPath

  if (!testPath) {
    throw new Error('Could not determine the integration test file path.')
  }

  return path.dirname(testPath)
}

const isMongo = mongooseList.includes(process.env.NEXTBASE_DATABASE!)

const matchesDatabase = ({ db = 'all' }: TestOptions = {}): boolean => {
  if (typeof db === 'function') {
    return db(getCurrentDatabaseAdapter())
  }

  if (db === 'mongo') {
    return isMongo
  }

  if (db === 'drizzle') {
    return !isMongo
  }

  return true
}

export { isMongo }
