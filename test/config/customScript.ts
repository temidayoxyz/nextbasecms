import { writeFileSync } from 'fs'
import { strictObject } from 'nextbase'
import { defineCLICommand } from 'nextbase/cli'

import { testFilePath } from './testFilePath.js'

export const createStartServerCommand = defineCLICommand({
  description: 'Write the current users to the CLI test file.',
  handler: async ({ getNextbase }) => {
    const nextbase = await getNextbase()
    const data = await nextbase.find({ collection: 'users', overrideAccess: true })

    writeFileSync(testFilePath, JSON.stringify(data), 'utf-8')
  },
  input: strictObject({}),
})

// eslint-disable-next-line no-restricted-exports
export default createStartServerCommand
