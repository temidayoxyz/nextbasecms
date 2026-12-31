import { _internal_jobSystemGlobals, _internal_resetJobSystemGlobals } from 'nextbase'
import { wait } from 'nextbase/shared'
import { fileURLToPath } from 'url'
import { expect } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { devUser } from '../credentials.js'
import { timeFreeze, timeTravel, waitUntilAutorunIsDone, withoutAutoRun } from './utilities.js'

let token: string

const { email, password } = devUser

_internal_jobSystemGlobals.shouldAutoRun = false
_internal_jobSystemGlobals.shouldAutoSchedule = false

test.suite(
  'Queues - scheduling, without automatic scheduling handling',
  { config: './config.schedules.ts' },
  () => {
    test.afterAll(async () => {
      // Ensure no new crons are scheduled
      _internal_jobSystemGlobals.shouldAutoRun = false
      _internal_jobSystemGlobals.shouldAutoSchedule = false
      // Wait 3 seconds to ensure all currently-running crons are done. If we shut down the db while a function is running, it can cause issues
      // Cron function runs may persist after a test has finished
      await wait(3000)
      _internal_resetJobSystemGlobals()
    })

    test.afterEach(() => {
      _internal_jobSystemGlobals.shouldAutoRun = false
      _internal_jobSystemGlobals.shouldAutoSchedule = false
    })

    test.beforeEach(async ({ nextbase, restClient }) => {
      const data = await restClient
        .POST('/users/login', {
          body: JSON.stringify({
            email,
            password,
          }),
        })
        .then((res) => res.json())

      if (data.token) {
        token = data.token
      }
      nextbase.config.jobs.deleteJobOnComplete = true
      _internal_jobSystemGlobals.shouldAutoRun = true
      _internal_jobSystemGlobals.shouldAutoSchedule = true
    })

    test('should preserve job statistics across scheduled queues', async ({ nextbase }) => {
      await withoutAutoRun(async () => {
        await nextbase.jobs.handleSchedules({ queue: 'autorunSecond' })
        const first = await nextbase.findGlobal({ slug: 'nextbase-jobs-stats', overrideAccess: true })
        expect(first.stats).toHaveProperty(
          'scheduledRuns.queues.autorunSecond.tasks.EverySecond.lastScheduledRun',
          expect.any(String),
        )

        await nextbase.jobs.handleSchedules({ queue: 'default' })
        const updated = await nextbase.findGlobal({
          slug: 'nextbase-jobs-stats',
          overrideAccess: true,
        })
        expect(updated).toMatchObject({ stats: first.stats })
        expect(updated.stats).toHaveProperty(
          'scheduledRuns.queues.default.tasks.EverySecondMax2.lastScheduledRun',
          expect.any(String),
        )
      })
    })

    test('can auto-schedule through local API and autorun jobs', async ({ nextbase }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await nextbase.jobs.handleSchedules({ queue: 'autorunSecond' })

      // Do not call nextbase.jobs.run{silent: true})

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(1)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('can auto-schedule through local API and autorun jobs when passing allQueues', async ({
      nextbase,
    }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await nextbase.jobs.handleSchedules({ queue: 'autorunSecond', allQueues: true })

      // Do not call nextbase.jobs.run{silent: true})

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(1)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('should not auto-schedule through local API and autorun jobs when not passing queue and schedule is not set on the default queue', async ({
      nextbase,
    }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await nextbase.jobs.handleSchedules()

      // Do not call nextbase.jobs.run{silent: true})

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(0)
    })

    test('can auto-schedule through handleSchedules REST API and autorun jobs', async ({
      nextbase,
      restClient,
    }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await restClient.GET('/nextbase-jobs/handle-schedules?queue=autorunSecond', {
        headers: {
          Authorization: `JWT ${token}`,
        },
      })

      // Do not call nextbase.jobs.run({silent: true})

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(1)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('can auto-schedule through run REST API and autorun jobs', async ({
      nextbase,
      restClient,
    }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await restClient.GET('/nextbase-jobs/run?silent=true&allQueues=true', {
        headers: {
          Authorization: `JWT ${token}`,
        },
      })

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(1)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('do not auto-schedule through run REST API when passing disableScheduling=true', async ({
      nextbase,
      restClient,
    }) => {
      // Do not call nextbase.jobs.queue() - the `EverySecond` task should be scheduled here
      await restClient.GET('/nextbase-jobs/run?silent=true&disableScheduling=true', {
        headers: {
          Authorization: `JWT ${token}`,
        },
      })

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(0)
    })

    test('ensure scheduler does not schedule more jobs than needed if executed sequentially', async ({
      nextbase,
    }) => {
      await withoutAutoRun(async () => {
        for (let i = 0; i < 3; i++) {
          await nextbase.jobs.handleSchedules({ allQueues: true })
        }
      })

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(1)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('ensure scheduler max-one-job condition, by default, ignores jobs not scheduled by scheduler', async ({
      nextbase,
    }) => {
      await withoutAutoRun(async () => {
        for (let i = 0; i < 2; i++) {
          await nextbase.jobs.queue({
            task: 'EverySecond',
            queue: 'autorunSecond',
            input: {
              message: 'This task runs every second',
            },
            overrideAccess: true,
          })
        }
        for (let i = 0; i < 3; i++) {
          await nextbase.jobs.handleSchedules({ allQueues: true })
        }
      })

      await waitUntilAutorunIsDone({
        nextbase,
        queue: 'autorunSecond',
        onlyScheduled: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(3)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('ensure scheduler max-one-job condition, respects jobs not scheduled by scheduler due to task setting onlyScheduled: false', async ({
      nextbase,
    }) => {
      timeFreeze()
      await withoutAutoRun(async () => {
        for (let i = 0; i < 2; i++) {
          await nextbase.jobs.queue({
            task: 'EverySecondMax2',
            input: {
              message: 'This task runs every second - max 2 per second',
            },
            overrideAccess: true,
          })
        }
        for (let i = 0; i < 3; i++) {
          await nextbase.jobs.handleSchedules({ queue: 'default' })
        }
      })

      timeTravel(20) // Advance time to satisfy the waitUntil of newly scheduled jobs

      await nextbase.jobs.run({
        limit: 100,
        silent: true,
        overrideAccess: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(2) // Would be 4 by default, if only scheduled jobs were respected in handleSchedules condition
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second - max 2 per second')
    })

    test('ensure scheduler does not schedule more jobs than needed if executed sequentially - max. 2 jobs configured', async ({
      nextbase,
    }) => {
      timeFreeze()
      for (let i = 0; i < 3; i++) {
        await nextbase.jobs.handleSchedules({ queue: 'default' })
      }

      // Advance time to satisfy the waitUntil of newly scheduled jobs
      timeTravel(20)

      // default queue is not scheduled to autorun
      await nextbase.jobs.run({
        silent: true,
        overrideAccess: true,
      })

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(2)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second - max 2 per second')
    })

    test('ensure job is scheduled every second', async ({ nextbase }) => {
      timeFreeze()
      for (let i = 0; i < 3; i++) {
        await withoutAutoRun(async () => {
          // Call it twice to test that it only schedules one
          await nextbase.jobs.handleSchedules({ allQueues: true })
          await nextbase.jobs.handleSchedules({ allQueues: true })
        })
        // Advance time to satisfy the waitUntil of newly scheduled jobs
        timeTravel(20)

        await waitUntilAutorunIsDone({
          nextbase,
          queue: 'autorunSecond',
          onlyScheduled: true,
        })
      }

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(3)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second')
    })

    test('ensure job is scheduled every second - max. 2 jobs configured', async ({ nextbase }) => {
      timeFreeze()

      for (let i = 0; i < 3; i++) {
        await withoutAutoRun(async () => {
          // Call it 3x to test that it only schedules two
          await nextbase.jobs.handleSchedules({ queue: 'default' })
          await nextbase.jobs.handleSchedules({ queue: 'default' })
          await nextbase.jobs.handleSchedules({ queue: 'default' })
        })

        // Advance time to satisfy the waitUntil of newly scheduled jobs
        timeTravel(20)

        // default queue is not scheduled to autorun => run manually
        await nextbase.jobs.run({
          silent: true,
          overrideAccess: true,
        })
      }

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        where: {
          title: {
            equals: 'This task runs every second - max 2 per second',
          },
        },
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(6)
      expect(allSimples?.docs?.[0]?.title).toBe('This task runs every second - max 2 per second')
    })

    test('should not auto-schedule through automatic crons if scheduler set to manual', async ({
      nextbase,
    }) => {
      // Autorun runs every second - so should definitely be done if we wait 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000)) // Should not flake, as we are expecting nothing to happen

      const allSimples = await nextbase.find({
        collection: 'simple',
        limit: 100,
        overrideAccess: true,
      })

      expect(allSimples.totalDocs).toBe(0)
    })
  },
)
