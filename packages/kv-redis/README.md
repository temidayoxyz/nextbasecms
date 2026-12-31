# Redis KV Adapter for Nextbase CMS (beta)

This package provides a way to use [Redis](https://redis.io) as a KV adapter with Nextbase CMS.

## Installation

```sh
pnpm add @nextbasecms/kv-redis
```

## Usage

```ts
import { redisKVAdapter } from '@nextbasecms/kv-redis'

export default buildConfig({
  collections: [Media],
  kv: redisKVAdapter({
    // Redis connection URL. Defaults to process.env.REDIS_URL
    redisURL: 'redis://localhost:6379',
    // Optional prefix for Redis keys to isolate the store. Defaults to 'nextbase-kv'
    keyPrefix: 'kv-storage',
  }),
})
```

Then you can access the KV storage using `nextbase.kv`:

```ts
await nextbase.kv.set('key', { value: 1 })
const data = await nextbase.kv.get('key')
nextbase.logger.info(data)
```
