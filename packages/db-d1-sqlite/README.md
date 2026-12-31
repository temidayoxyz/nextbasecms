# Nextbase CMS D1 SQLite Adapter

Official D1 SQLite adapter for Nextbase CMS.

- [Main Repository](https://example.invalid/nextbase)
- Nextbase CMS Docs

## Installation

```bash
npm install @nextbasecms/db-d1-sqlite
```

## Usage

```ts
import { sqliteD1Adapter } from '@nextbasecms/db-d1-sqlite'

export default buildConfig({
  // Your config goes here
  collections: [
    // Collections go here
  ],
  // Configure the D1 adapter here
  db: sqliteD1Adapter({
    // D1-specific arguments go here.
    // `binding` is required and should match the D1 database binding name in your Cloudflare Worker environment.
    binding: cloudflare.env.D1,
  }),
})
```

More detailed usage can be found in the Nextbase CMS Docs.
