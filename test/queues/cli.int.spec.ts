import { _internal_jobSystemGlobals, _internal_resetJobSystemGlobals, getNextbase } from 'nextbase'
import { wait } from 'nextbase/shared'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { waitUntilAutorunIsDone } from './utilities.js'

test.suite('Queues - CLI', { config: './config.ts', cron: false }, () => {
  test('ensure consecutive getNextbase call with cron: true will autorun jobs', async ({
    config,
    nextbase,
  }) => {
    await nextbase.jobs.queue({
      workflow: 'inlineTaskTest',
      queue: 'autorunSecond',
      input: {
        message: 'hello!',
      },
      overrideAccess: true,
    })

    const previousDropDatabase = process.env.NEXTBASE_DROP_DATABASE

    process.env.NEXTBASE_DROP_DATABASE = 'false'

    // Second instance of nextbase with the only purpose of running cron jobs
    const _nextbase2 = await getNextbase({
      config,
      cron: true,
    })

    await waitUntilAutorunIsDone({
      nextbase,
      queue: 'autorunSecond',
    })

    const allSimples = await nextbase.find({
      collection: 'simple',
      limit: 100,
      overrideAccess: true,
    })

    expect(allSimples.totalDocs).toBe(1)
    expect(allSimples?.docs?.[0]?.title).toBe('hello!')

    // Shut down safely:
    // Ensure no new crons are scheduled
    _internal_jobSystemGlobals.shouldAutoRun = false
    _internal_jobSystemGlobals.shouldAutoSchedule = false
    // Wait 3 seconds to ensure all currently-running crons are done. If we shut down the db while a function is running, it can cause issues
    // Cron function runs may persist after a test has finished
    await wait(3000)
    // getNextbase may return the fixture-owned instance for the same config. Leave that instance
    // connected for the fixture's next per-test reset; the file-scoped fixture destroys it later.
    if (_nextbase2 !== nextbase) {
      await _nextbase2.destroy()
    }
    _internal_resetJobSystemGlobals()

    if (previousDropDatabase === undefined) {
      delete process.env.NEXTBASE_DROP_DATABASE
    } else {
      process.env.NEXTBASE_DROP_DATABASE = previousDropDatabase
    }
  })

  test('can run migrate CLI without jobs attempting to run', async ({ cli }) => {
    await cli('migrate')

    // Wait 3 seconds to let potential autorun crons trigger
    await new Promise((resolve) => setTimeout(resolve, 3000))

    // Expect no errors. Previously, this would throw an "error: relation "nextbase_jobs" does not exist" error
    expect(true).toBe(true)
  })
})
