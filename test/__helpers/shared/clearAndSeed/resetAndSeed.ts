import type { Nextbase } from 'nextbase'

import type { TestDataConfig } from './testDataConfig.js'

import { getUploadDirectories } from './getUploadDirectories.js'
import { seedDB } from './seed.js'

export const resetAndSeed = async ({
  alwaysSeed,
  deleteOnly,
  nextbase,
  seed,
  suite,
}: {
  alwaysSeed?: boolean
  deleteOnly?: boolean
  nextbase: Nextbase
} & TestDataConfig): Promise<void> => {
  await seedDB({
    _nextbase: nextbase,
    alwaysSeed,
    collectionSlugs: nextbase.config.collections.map(({ slug }) => slug),
    deleteOnly,
    seedFunction: seed,
    snapshotKey: suite,
    uploadsDir: getUploadDirectories({ nextbase }),
  })
}
