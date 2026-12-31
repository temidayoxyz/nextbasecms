# Nextbase CMS Postgres Adapter

Official Postgres adapter for Nextbase CMS.

- [Main Repository](https://example.invalid/nextbase)
- Nextbase CMS Docs

## Installation

```bash
npm install @nextbasecms/db-postgres
```

## Usage

```ts
import { buildConfig } from 'nextbase'
import { postgresAdapter } from '@nextbasecms/db-postgres'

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
