import { describe, expect, it, vi } from 'vitest'

import type { Nextbase } from '../index.js'

import { createNextbaseRequest } from './createNextbaseRequest.js'

describe('createNextbaseRequest - URL construction', () => {
  const mockNextbase = {
    config: {
      serverURL: undefined,
      i18n: {
        fallbackLanguage: 'en',
        supportedLanguages: { en: {} },
        translations: {},
      },
      localization: undefined,
    },
    logger: {
      error: vi.fn(),
    },
  } as unknown as Nextbase

  it('should use req.url when provided and serverURL is undefined', async () => {
    const req = {
      url: 'http://example.com/api/test',
    }

    const result = await createNextbaseRequest({ nextbase: mockNextbase, req })

    expect(result.url).toBe('http://example.com/api/test')
    expect(mockNextbase.logger.error).not.toHaveBeenCalled()
  })

  it('should use serverURL when req.url is not provided', async () => {
    const nextbaseWithServerURL = {
      config: {
        serverURL: 'http://configured-server.com',
        i18n: {
          fallbackLanguage: 'en',
          supportedLanguages: { en: {} },
          translations: {},
        },
        localization: undefined,
      },
      logger: {
        error: vi.fn(),
      },
    } as unknown as Nextbase

    const req = {}

    const result = await createNextbaseRequest({
      nextbase: nextbaseWithServerURL,
      req,
      urlSuffix: '/api',
    })

    expect(result.url).toContain('http://configured-server.com/api')
    expect(nextbaseWithServerURL.logger.error).not.toHaveBeenCalled()
  })

  it('should prioritize req.url over serverURL', async () => {
    const nextbaseWithServerURL = {
      config: {
        serverURL: 'http://configured-server.com',
        i18n: {
          fallbackLanguage: 'en',
          supportedLanguages: { en: {} },
          translations: {},
        },
        localization: undefined,
      },
      logger: {
        error: vi.fn(),
      },
    } as unknown as Nextbase

    const req = {
      url: 'http://actual-request.com/api/test',
    }

    const result = await createNextbaseRequest({ nextbase: nextbaseWithServerURL, req })

    expect(result.url).toBe('http://actual-request.com/api/test')
    expect(nextbaseWithServerURL.logger.error).not.toHaveBeenCalled()
  })

  it('should fall back to localhost when neither req.url nor serverURL provided', async () => {
    const req = {}

    const result = await createNextbaseRequest({ nextbase: mockNextbase, req })

    expect(result.url).toBe('http://localhost/')
    expect(mockNextbase.logger.error).not.toHaveBeenCalled()
  })

  it('should append urlSuffix to serverURL when used', async () => {
    const nextbaseWithServerURL = {
      config: {
        serverURL: 'http://configured-server.com',
        i18n: {
          fallbackLanguage: 'en',
          supportedLanguages: { en: {} },
          translations: {},
        },
        localization: undefined,
      },
      logger: {
        error: vi.fn(),
      },
    } as unknown as Nextbase

    const req = {}

    const result = await createNextbaseRequest({
      nextbase: nextbaseWithServerURL,
      req,
      urlSuffix: '/api/preview',
    })

    expect(result.url).toContain('/api/preview')
    expect(nextbaseWithServerURL.logger.error).not.toHaveBeenCalled()
  })

  it('should append urlSuffix to fallback URL when neither req.url nor serverURL provided', async () => {
    const req = {}

    const result = await createNextbaseRequest({ nextbase: mockNextbase, req, urlSuffix: '/api/test' })

    expect(result.url).toBe('http://localhost/api/test')
    expect(mockNextbase.logger.error).not.toHaveBeenCalled()
  })
})
