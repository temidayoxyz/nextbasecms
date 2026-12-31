import type { Config, Nextbase } from 'nextbase'
import { describe, beforeAll, beforeEach, it, expect, vitest } from 'vitest'
import nodemailer from 'nodemailer'

import { nextbaseCloudEmail } from './email.js'

describe('email', () => {
  let defaultConfig: Config
  const skipVerify = true
  const defaultDomain = 'test.com'
  const apiKey = 'test'

  const mockedNextbase: Nextbase = vitest.fn() as unknown as Nextbase

  beforeAll(() => {
    // Mock createTestAccount to prevent calling external services
    vitest.spyOn(nodemailer, 'createTestAccount').mockImplementation(() => {
      return Promise.resolve({
        imap: { host: 'imap.test.com', port: 993, secure: true },
        pass: 'testpass',
        pop3: { host: 'pop3.test.com', port: 995, secure: true },
        smtp: { host: 'smtp.test.com', port: 587, secure: false },
        user: 'testuser',
        web: 'https://webmail.test.com',
      })
    })
  })

  beforeEach(() => {
    defaultConfig = { db: { defaultIDType: 'text', init: () => ({}) as any }, secret: '' }
  })

  describe('not in Nextbase Cloud', () => {
    it('should return undefined', async () => {
      const email = await nextbaseCloudEmail({
        apiKey,
        config: defaultConfig,
        defaultDomain,
        skipVerify,
      })

      expect(email).toBeUndefined()
    })
  })

  describe('in Nextbase Cloud', () => {
    beforeEach(() => {
      process.env.NEXTBASE_CLOUD = 'true'
    })

    it('should respect NEXTBASE_CLOUD env var', async () => {
      const email = await nextbaseCloudEmail({
        apiKey,
        config: defaultConfig,
        defaultDomain,
        skipVerify,
      })
      expect(email).toBeDefined()
    })

    it('should allow setting fromName and fromAddress', async () => {
      const defaultFromName = 'custom from name'
      const defaultFromAddress = 'custom@fromaddress.com'
      const configWithFrom: Config = {
        ...defaultConfig,
      }
      const email = await nextbaseCloudEmail({
        apiKey,
        config: configWithFrom,
        defaultDomain,
        defaultFromAddress,
        defaultFromName,
        skipVerify,
      })

      const initializedEmail = email!({ nextbase: mockedNextbase })

      expect(initializedEmail.defaultFromName).toStrictEqual(defaultFromName)
      expect(initializedEmail.defaultFromAddress).toStrictEqual(defaultFromAddress)
    })
  })
})
