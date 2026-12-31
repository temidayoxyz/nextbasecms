import type { Endpoint, NextbaseHandler } from 'nextbase'

import { status as httpStatus } from 'http-status'
import * as qs from 'qs-esm'

import type { TestDataConfig } from './testDataConfig.js'

import { path } from './reInitializeDB.js'
import { resetAndSeed } from './resetAndSeed.js'

export const createReInitEndpoint = ({ seed, suite }: TestDataConfig): Endpoint => {
  let resetQueue = Promise.resolve()

  const handler: NextbaseHandler = async (req) => {
    const { nextbase } = req

    if (!req.url) {
      throw new Error('Request URL is required')
    }

    const query: {
      deleteOnly?: string
    } = qs.parse(req.url.split('?')[1] ?? '', {
      depth: 10,
      ignoreQueryPrefix: true,
    })

    const reset = resetQueue.then(async () => {
      await resetAndSeed({
        deleteOnly: query.deleteOnly === 'true',
        nextbase,
        seed,
        suite,
      })
    })
    resetQueue = reset.catch(() => undefined)

    try {
      await reset

      return Response.json(
        {
          message: 'Database reset and seed run successfully.',
        },
        {
          status: httpStatus.OK,
        },
      )
    } catch (err) {
      nextbase.logger.error(err)
      return createErrorResponse(err)
    }
  }

  return {
    handler,
    method: 'post',
    path,
  }
}

const createErrorResponse = (error: unknown): Response =>
  Response.json(
    {
      message: error instanceof Error ? error.message : String(error),
    },
    {
      status: httpStatus.INTERNAL_SERVER_ERROR,
    },
  )
