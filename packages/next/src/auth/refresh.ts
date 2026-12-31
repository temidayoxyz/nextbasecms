'use server'

import type { RefreshArgs } from 'nextbase/auth'

import { refresh as refreshFn } from 'nextbase/auth'

import { nextServerAdapter } from '../adapters/server.js'

export async function refresh(
  args: Omit<RefreshArgs, 'serverAdapter'>,
): Promise<{ message: string; success: boolean }> {
  return refreshFn({ ...args, serverAdapter: nextServerAdapter })
}
