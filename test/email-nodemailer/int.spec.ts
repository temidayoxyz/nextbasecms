import type { NodemailerAdapterArgs } from '@nextbasecms/email-nodemailer'

import { nodemailerAdapter } from '@nextbasecms/email-nodemailer'
import { expect, type Mock, vi } from 'vitest'

import { test } from '../__helpers/int/vitest.js'

let mockedSendEmail: Mock

const overrideRecipientAddress = 'overriden@example.com'

type EmailReturnType = {
  subject: string
  text: string
  to: string
}

test.suite('@nextbasecms/email-nodemailer', { config: './config.ts' }, () => {
  test.beforeEach(() => {
    mockedSendEmail = vi.fn()
  })

  test.describe('without basic config', () => {
    test.beforeEach(async ({ nextbase }) => {
      // Partially mocked transport
      const mockedTransport = {
        sendMail: (message) => {
          mockedSendEmail()
          return message
        },
      } as NodemailerAdapterArgs['transport']

      const adapter = await nodemailerAdapter({
        defaultFromAddress: 'test@example.com',
        defaultFromName: 'Test',
        skipVerify: true,
        transport: mockedTransport,
      })

      const mockedAdapter = adapter({ nextbase })

      nextbase.email = mockedAdapter
    })

    test('sends email with overrideRecipientAddress', async ({ nextbase }) => {
      const email = (await nextbase.email.sendEmail({
        to: 'dev@example.com',
        text: 'Hello, world!',
        subject: 'Test email',
      })) as EmailReturnType

      expect(email.to).toEqual('dev@example.com')
    })
  })

  test.describe('with overrideRecipientAddress', () => {
    test.beforeEach(async ({ nextbase }) => {
      // Partially mocked transport
      const mockedTransport = {
        sendMail: (message) => {
          mockedSendEmail()
          return message
        },
      } as NodemailerAdapterArgs['transport']

      const adapter = await nodemailerAdapter({
        overrideRecipientAddress,
        defaultFromAddress: 'test@example.com',
        defaultFromName: 'Test',
        skipVerify: true,
        transport: mockedTransport,
      })

      const mockedAdapter = adapter({ nextbase })

      nextbase.email = mockedAdapter
    })

    test('sends email with overrideRecipientAddress', async ({ nextbase }) => {
      const email = (await nextbase.email.sendEmail({
        to: 'dev@example.com',
        text: 'Hello, world!',
        subject: 'Test email',
      })) as EmailReturnType

      expect(email.to).toEqual(overrideRecipientAddress)
    })
  })
})
