import type { BaseNextbase } from '../index.js'
import type { NextbaseRequest } from '../types/index.js'

import { describe, expect, it } from 'vitest'

import { extractJWT } from './extractJWT.js'

type MinimalNextbase = Pick<BaseNextbase, 'config'>

const makeNextbase = (csrf: string[], cookiePrefix = 'nextbase'): MinimalNextbase =>
  ({
    config: {
      auth: { jwtOrder: ['JWT', 'Bearer', 'cookie'] },
      cookiePrefix,
      csrf,
    },
  }) as unknown as MinimalNextbase

const makeHeaders = (entries: Record<string, string>): Headers => new Headers(entries)

describe('extractJWT', () => {
  describe('cookie strategy', () => {
    it('returns null when there is no token cookie', () => {
      const headers = makeHeaders({})
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('accepts a matching Origin against the csrf allowlist', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Origin: 'https://myapp.com',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBe('abc')
    })

    it('rejects a non-matching Origin against the csrf allowlist', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Origin: 'https://attacker.com',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('accepts Sec-Fetch-Site: same-origin when Origin is absent', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        'Sec-Fetch-Site': 'same-origin',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBe('abc')
    })

    it('rejects Sec-Fetch-Site: cross-site when Origin is absent', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        'Sec-Fetch-Site': 'cross-site',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    describe('cross-site top-level navigation', () => {
      const navigationHeaders = {
        Cookie: 'nextbase-token=abc',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'cross-site',
      }
      const nextbase = makeNextbase(['https://myapp.com']) as BaseNextbase

      it.each(['GET', 'HEAD'])('accepts a %s navigation', (method) => {
        const headers = makeHeaders(navigationHeaders)

        expect(extractJWT({ headers, nextbase, req: { method } as NextbaseRequest })).toBe('abc')
      })

      it('accepts a navigation when the method is unknown', () => {
        const headers = makeHeaders(navigationHeaders)

        expect(extractJWT({ headers, nextbase })).toBe('abc')
      })

      it('rejects a navigation with an unsafe method', () => {
        const headers = makeHeaders(navigationHeaders)
        const req = { headers, method: 'POST', nextbase } as NextbaseRequest

        expect(extractJWT(req)).toBeNull()
        expect(extractJWT({ headers, nextbase, req })).toBeNull()
      })

      it('rejects a navigation into a frame', () => {
        const headers = makeHeaders({
          ...navigationHeaders,
          'Sec-Fetch-Dest': 'iframe',
        })

        expect(
          extractJWT({
            headers,
            nextbase,
            req: { method: 'GET' } as NextbaseRequest,
          }),
        ).toBeNull()
      })

      it('rejects a cross-site fetch', () => {
        const headers = makeHeaders({
          ...navigationHeaders,
          'Sec-Fetch-Dest': 'empty',
          'Sec-Fetch-Mode': 'cors',
        })

        expect(
          extractJWT({
            headers,
            nextbase,
            req: { method: 'GET' } as NextbaseRequest,
          }),
        ).toBeNull()
      })
    })

    it('falls back to a matching Referer origin when both Origin and Sec-Fetch-Site are absent (regression #17565)', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Referer: 'http://myapp.local/admin/login',
      })
      const nextbase = makeNextbase(['http://myapp.local'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBe('abc')
    })

    it('rejects a non-matching Referer origin when both Origin and Sec-Fetch-Site are absent', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Referer: 'http://attacker.local/admin/login',
      })
      const nextbase = makeNextbase(['http://myapp.local'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('rejects a malformed Referer when both Origin and Sec-Fetch-Site are absent', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Referer: 'not-a-url',
      })
      const nextbase = makeNextbase(['http://myapp.local'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('should reject a disallowed Origin even with a trusted Referer', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        Origin: 'https://attacker.com',
        Referer: 'https://myapp.com/admin',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('should reject cross-site requests even with a trusted Referer', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
        'Sec-Fetch-Site': 'cross-site',
        Referer: 'https://myapp.com/admin',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('rejects when Origin, Sec-Fetch-Site, and Referer are all absent and csrf is configured', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
      })
      const nextbase = makeNextbase(['https://myapp.com'])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBeNull()
    })

    it('accepts the cookie when csrf is not configured, even without Origin, Sec-Fetch-Site, or Referer', () => {
      const headers = makeHeaders({
        Cookie: 'nextbase-token=abc',
      })
      const nextbase = makeNextbase([])

      expect(extractJWT({ headers, nextbase: nextbase as BaseNextbase })).toBe('abc')
    })
  })
})
