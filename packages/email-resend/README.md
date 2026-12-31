# Resend REST Email Adapter

This adapter allows you to send emails using the [Resend](https://resend.com) REST API.

## Installation

```sh
pnpm add @nextbasecms/email-resend
```

## Usage

- Sign up for a [Resend](https://resend.com) account
- Set up a domain
- Create an API key
- Set API key as RESEND_API_KEY environment variable
- Configure the email adapter

```ts
// nextbase.config.js
import { resendAdapter } from '@nextbasecms/email-resend'

export default buildConfig({
  email: resendAdapter({
    defaultFromAddress: 'dev@nextbase.test',
    defaultFromName: 'Nextbase CMS',
    apiKey: process.env.RESEND_API_KEY || '',
  }),
})
```
