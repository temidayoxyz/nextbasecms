# Nextbase CMS Postgres Adapter

Official Postgres adapter for Nextbase CMS.

- [Main Repository](https://github.com/payloadcms/payload)
- Nextbase CMS Docs

## Installation

```bash
npm install @payloadcms/db-postgres
```

## Usage

```ts
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'

export default buildConfig({
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL,
    },
  }),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
