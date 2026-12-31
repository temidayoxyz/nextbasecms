import { nodemailerAdapter } from '@nextbasecms/email-nodemailer'
import nodemailer from 'nodemailer'

import type { NextbaseCloudEmailOptions } from './types.js'

type NodemailerAdapter = ReturnType<typeof nodemailerAdapter>

export const nextbaseCloudEmail = async (
  args: NextbaseCloudEmailOptions,
): Promise<NodemailerAdapter | undefined> => {
  if (process.env.NEXTBASE_CLOUD !== 'true' || !args) {
    return undefined
  }

  if (!args.apiKey) {
    throw new Error('apiKey must be provided to use cloud email')
  }
  if (!args.defaultDomain) {
    throw new Error('defaultDomain must be provided to use cloud email')
  }

  // Check if already has email configuration

  if (args.config.email) {
    // eslint-disable-next-line no-console
    console.log(
      'An email adapter is already configured. Set `email: false` in the cloud plugin options to disable its email service.',
    )
    return args.config.email
  }

  const { apiKey, defaultDomain, skipVerify } = args

  const customDomainEnvs = Object.keys(process.env).filter(
    (e) => e.startsWith('NEXTBASE_CLOUD_EMAIL_DOMAIN_') && !e.endsWith('API_KEY'),
  )

  const customDomains = customDomainEnvs.map((e) => process.env[e]).filter(Boolean)

  if (customDomains.length) {
    // eslint-disable-next-line no-console
    console.log(
      `Configuring cloud email for ${[defaultDomain, ...(customDomains || [])].join(', ')}`,
    )
  }

  const defaultFromName = args.defaultFromName || 'Nextbase CMS'
  const defaultFromAddress =
    args.defaultFromAddress || `cms@${customDomains.length ? customDomains[0] : defaultDomain}`

  const emailAdapter = await nodemailerAdapter({
    defaultFromAddress,
    defaultFromName,
    skipVerify,
    transport: nodemailer.createTransport({
      auth: {
        pass: apiKey,
        user: 'resend',
      },
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
    }),
  })

  return emailAdapter
}
