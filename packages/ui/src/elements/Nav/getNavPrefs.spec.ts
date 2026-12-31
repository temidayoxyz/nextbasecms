import type { NextbaseRequest } from 'nextbase'

import { expect, test, vi } from 'vitest'

import { getNavPrefs } from './getNavPrefs.js'

test.each([undefined, 'document-transaction'])(
  'should read navigation preferences outside a concurrent document transaction (%s)',
  async (transactionID) => {
    const transactions: NextbaseRequest['transactionID'][] = []
    const find = vi.fn(async ({ req: preferencesReq }: { req: NextbaseRequest }) => {
      transactions.push(preferencesReq.transactionID)
      req.transactionID = 'document-transaction'

      return { docs: [{ value: { activeTab: 'folders', groups: { Content: true }, open: false } }] }
    })
    const req = {
      nextbase: { find },
      transactionID,
      user: { id: 'user-id', collection: 'users' },
    } as unknown as NextbaseRequest

    const preferences = await getNavPrefs(req)

    expect(transactions).toEqual([undefined, undefined])
    expect(req.transactionID).toBe('document-transaction')
    expect(preferences).toEqual({
      activeTab: 'folders',
      groups: { Content: true },
      open: false,
    })
  },
)
