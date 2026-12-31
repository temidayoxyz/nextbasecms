# Nextbase CMS MongoDB Adapter

Official MongoDB adapter for Nextbase CMS.

- [Main Repository](https://example.invalid/nextbase)
- Nextbase CMS Docs

## Installation

```bash
npm install @nextbasecms/db-mongodb
```

## Usage

```ts
import { buildConfig } from 'nextbase'
import { mongooseAdapter } from '@nextbasecms/db-mongodb'

export default buildConfig({
  db: mongooseAdapter({
    url: process.env.DATABASE_URL,
  }),
  // ...rest of config
})
```

More detailed usage can be found in the Nextbase CMS Docs.
