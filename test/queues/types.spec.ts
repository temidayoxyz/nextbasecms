import type { Job, JobTaskStatus, NextbaseTypes } from 'nextbase'

import { describe, expect, test } from 'tstyche'

import type { MyUpdatePostWorkflowType, NextbaseJob, NextbaseJobsStat } from './nextbase-types.js'

describe('Job type', () => {
  test('should use the generated nextbase-jobs collection type', () => {
    expect<Job['id']>().type.toBe<string>()
    expect<Job['meta']>().type.toBe<NextbaseJob['meta']>()
    expect<Job['processingToken']>().type.toBe<NextbaseJob['processingToken']>()
    expect<Job['processingUntil']>().type.toBe<NextbaseJob['processingUntil']>()
    expect<Job['taskStatus']>().type.toBe<JobTaskStatus>()
  })

  test('should narrow input from a generated workflow slug', () => {
    expect<Job<'updatePost'>['input']>().type.toBe<MyUpdatePostWorkflowType['input']>()
  })

  test('should generate the jobs stats global whenever jobs are enabled', () => {
    expect<NextbaseTypes['globals']['nextbase-jobs-stats']>().type.toBe<NextbaseJobsStat>()
  })
})
