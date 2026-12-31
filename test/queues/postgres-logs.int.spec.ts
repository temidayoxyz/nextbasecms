/* eslint vitest/no-standalone-expect: ["error", { "additionalTestBlockFunctions": ["test"] }] -- Tests use the shared fixture wrapper. */

import type { PostgresAdapter } from '@nextbasecms/db-postgres'
import type { Job } from 'nextbase'

import { expect, vitest } from 'vitest'

import { test } from '../__helpers/int/vitest.js'
import { withoutAutoRun } from './utilities.js'

const failedJobClaimConstraint = 'nextbase_jobs_processing_token_must_be_null'

test.suite(
  'queues - postgres logs',
  {
    config: './config.postgreslogs.ts',
    cron: false,
    db: (adapter) => adapter.startsWith('postgres'),
  },
  () => {
    test('ensure running jobs uses minimal db calls', async ({ nextbase }) => {
      await withoutAutoRun(async () => {
        const job = await nextbase.jobs.queue({
          input: {
            message: 'test',
          },
          overrideAccess: true,
          task: 'DoNothingTask',
        })

        // Count every console log (= db call)
        const consoleCount = vitest.spyOn(console, 'log').mockImplementation(() => {})

        const res = await nextbase.jobs.run({ overrideAccess: true })

        const queryCount = consoleCount.mock.calls.length
        consoleCount.mockRestore()
        expect(res).toEqual({
          jobStatus: { [job.id]: { status: 'success' } },
          remainingJobsFromQueried: 0,
        })
        // The task log append uses five of these statements.
        expect(queryCount).toBe(20)
      })
    })

    test.describe('transaction cleanup', () => {
      const createdJobIDs: Job['id'][] = []

      test.afterEach(async ({ nextbase }) => {
        const postgres = nextbase.db as unknown as PostgresAdapter

        for (const transactionID of Object.keys(postgres.sessions)) {
          await postgres.rollbackTransaction(transactionID)
        }

        await postgres.pool.query(
          `ALTER TABLE "nextbase_jobs" DROP CONSTRAINT IF EXISTS "${failedJobClaimConstraint}"`,
        )

        for (const jobID of createdJobIDs) {
          await nextbase.delete({ id: jobID, collection: 'nextbase-jobs', overrideAccess: true })
        }
        createdJobIDs.length = 0
      })

      test('should release the transaction when claiming jobs fails', async ({ nextbase }) => {
        await withoutAutoRun(async () => {
          const postgres = nextbase.db as unknown as PostgresAdapter

          const job = await nextbase.jobs.queue({
            input: {
              message: 'test failed claim',
            },
            overrideAccess: true,
            task: 'DoNothingTask',
          })
          createdJobIDs.push(job.id)

          await postgres.pool.query(
            `ALTER TABLE "nextbase_jobs" DROP CONSTRAINT IF EXISTS "${failedJobClaimConstraint}"`,
          )
          await postgres.pool.query(
            `ALTER TABLE "nextbase_jobs" ADD CONSTRAINT "${failedJobClaimConstraint}" CHECK ("processing_token" IS NULL)`,
          )

          await expect(nextbase.jobs.run({ overrideAccess: true, silent: true })).rejects.toThrow()

          expect(postgres.pool.totalCount - postgres.pool.idleCount).toBe(0)
        })
      })
    })
  },
)
