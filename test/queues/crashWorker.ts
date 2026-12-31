import { _internal_jobSystemGlobals, getNextbase } from 'nextbase'

import config from './config.crashWorker.js'

const jobID = JSON.parse(process.argv[2] ?? 'null') as null | number | string

if (jobID === null) {
  throw new Error('A job ID is required')
}

_internal_jobSystemGlobals.shouldAutoRun = false
_internal_jobSystemGlobals.shouldAutoSchedule = false

const nextbase = await getNextbase({ config, cron: false })

nextbase.config.jobs.processingLease.duration = Number(process.env.CRASH_WORKER_LEASE_DURATION)
nextbase.config.jobs.processingLease.safetyBuffer = Number(
  process.env.CRASH_WORKER_LEASE_SAFETY_BUFFER,
)
nextbase.config.jobs.deleteJobOnComplete = false

try {
  await nextbase.jobs.runByID({
    id: jobID,
    silent: true,
    overrideAccess: true,
  })
} finally {
  await nextbase.destroy()
}
