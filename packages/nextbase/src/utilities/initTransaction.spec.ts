import type { NextbaseRequest } from '../types/index.js'

import { describe, expect, it, vi } from 'vitest'

import { initTransaction } from './initTransaction.js'

describe('initTransaction', () => {
  it('should remove an unavailable transaction from the request', async () => {
    const req = {
      nextbase: {
        db: { beginTransaction: vi.fn().mockResolvedValue(null) },
      },
    } as unknown as NextbaseRequest

    await expect(initTransaction(req)).resolves.toBe(false)

    expect(req).not.toHaveProperty('transactionID')
  })

  it('should remove a rejected transaction from the request', async () => {
    const transactionError = new Error('transaction unavailable')
    const req = {
      nextbase: {
        db: { beginTransaction: vi.fn().mockRejectedValue(transactionError) },
      },
    } as unknown as NextbaseRequest

    await expect(initTransaction(req)).rejects.toBe(transactionError)

    expect(req).not.toHaveProperty('transactionID')
  })

  it('should remove an existing rejected transaction promise from the request', async () => {
    const transactionError = new Error('pending transaction unavailable')
    const transactionID = Promise.reject(transactionError)
    const req = {
      nextbase: { db: {} },
      transactionID,
    } as unknown as NextbaseRequest

    await expect(initTransaction(req)).rejects.toBe(transactionError)

    expect(req).not.toHaveProperty('transactionID')
  })

  it('should preserve a replacement transaction while a new transaction is pending', async () => {
    let resolveTransaction!: (transactionID: string) => void
    const rollbackTransaction = vi.fn().mockResolvedValue(undefined)
    const req = {
      nextbase: {
        db: {
          beginTransaction: vi.fn(
            () =>
              new Promise<string>((resolve) => {
                resolveTransaction = resolve
              }),
          ),
          rollbackTransaction,
        },
      },
    } as unknown as NextbaseRequest

    const initialization = initTransaction(req)

    req.transactionID = 'replacement-transaction'
    resolveTransaction('new-transaction')

    await expect(initialization).resolves.toBe(false)

    expect(req.transactionID).toBe('replacement-transaction')
    expect(rollbackTransaction).toHaveBeenCalledWith('new-transaction')
  })
})
