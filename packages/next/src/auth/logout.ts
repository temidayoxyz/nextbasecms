'use server'

import type { LogoutArgs } from 'nextbase/auth'

import { logout as logoutFn } from 'nextbase/auth'

import { nextServerAdapter } from '../adapters/server.js'

export async function logout(
  args: Omit<LogoutArgs, 'serverAdapter'>,
): Promise<{ message: string; success: boolean }> {
  return logoutFn({ ...args, serverAdapter: nextServerAdapter })
}
