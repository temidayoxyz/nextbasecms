import { strictObject } from 'nextbase'
import { defineCLICommand } from 'nextbase/cli'

import type { TestDataConfig } from './testDataConfig.js'

import { resetAndSeed } from './resetAndSeed.js'

export const createSeedCommand = ({ seed, suite }: TestDataConfig) =>
  defineCLICommand({
    description: `${seed ? 'Reset and seed' : 'Reset'} the ${suite} test suite database.`,
    handler: async ({ getNextbase }) => {
      const nextbase = await getNextbase()

      await resetAndSeed({
        alwaysSeed: true,
        nextbase,
        seed,
        suite,
      })

      nextbase.logger.info(
        `${seed ? 'Reset and seeded' : 'Reset'} the ${suite} test suite database.`,
      )
    },
    input: strictObject({}),
  })
