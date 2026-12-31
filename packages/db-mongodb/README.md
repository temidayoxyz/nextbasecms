# Nextbase CMS MongoDB Adapter

Official MongoDB adapter for Nextbase CMS.

- [Main Repository](https://github.com/payloadcms/payload)
- Nextbase CMS Docs

## Installation

```bash
npm install @payloadcms/db-mongodb
```

## Usage

```ts
import { buildConfig } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'

export default buildConfig({
  db: mongooseAdapter({
    url: process.env.DATABASE_URL,
  }),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
