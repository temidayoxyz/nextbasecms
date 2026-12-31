# Nextbase CMS Nextbase CMS + Remix Example

This example is built based on an old version of the website template.

The objective is to show to use the Local API with Remix framework.
This is achieved through monorepo with 2 apps:
[nextbase](./nextbase) - Next.js admin panel and definition of the Nextbase CMS config.
[website](./nextbase) - Remix website, imports the nextbase config from [nextbase](./nextbase)

## Setup

1. `cp ./nextbase/.env.example ./nextbase./.env` (copy the nextbase .env.example file to .env)
2. `cp ./website/.env.example ./website/.env` (copy the website .env.example file to .env)
3. `pnpm install`
4. `pnpm run dev:nextbase`
5. `pnpm run dev:website` (in a separate terminal)
