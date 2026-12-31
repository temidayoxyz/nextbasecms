# Nextbase CMS SQLite Adapter

Official SQLite adapter for Nextbase CMS.

- [Main Repository](https://example.invalid/nextbase)
- Nextbase CMS Docs

## Installation

```bash
npm install @nextbasecms/db-sqlite
```

## Usage

```ts
import { buildConfig } from 'nextbase/config'
import { sqliteAdapter } from '@nextbasecms/db-sqlite'

export default buildConfig({
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL,
    },
  }),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
