<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/inverse.svg">
  <img src="assets/brand/horizontal.svg" width="258" alt="Nextbase">
</picture>

# Nextbase CMS

Nextbase CMS is a TypeScript content management system under development. The website starter combines a Next.js site, a collection editor, a media library and a dashboard. Editors can prepare drafts, preview them and publish structured content through the same admin interface.

**Release status** — Development preview. See the [transformation ledger](docs/project/TRANSFORMATION-LEDGER.md) for verified work and [security review](docs/security.md) for outstanding risks.

## Start from this checkout

Use Git, Node.js 24.22.3 and pnpm 11.28.6. Run these commands at the root.

```sh
pnpm install --frozen-lockfile
pnpm run check:website
```

The check uses temporary SQLite storage. For an interactive tour without MongoDB, follow the [local preview instructions](docs/testing.md#local-preview). The development harness uses test accounts and must stay private.

## Create a website

New websites default to PostgreSQL. Create an empty PostgreSQL database named `nextbase_press` or supply your provider's PostgreSQL connection string in the generated site's `DATABASE_URL`. Use `--db=sqlite` for a local file or `--db=mongodb` for MongoDB. Existing sites keep their configured adapter.

```sh
pnpm run create:nextbase press
pnpm install
pnpm --filter @sites/press exec nextbase --help
pnpm --filter @sites/press dev
```

Review `sites/press/.env` before starting the site. Use an empty database and keep the generated secrets private. Open the server's printed URL at `/admin`, register the first editor and create a page with the slug `home`. Save a draft, preview it and publish it. Visit the public homepage in a signed-out session.

The scaffold uses the local workspace. Registry packages with the inherited names may contain different code. Keep the generated site in the checkout until compatible Nextbase releases exist.

## Work with Nextbase

| Task | Guide |
| --- | --- |
| Publish articles and manage media | [Editorial workflow](docs/project/EDITORIAL-WORKFLOW.md) |
| Change public presentation | [Studio and Journal](docs/themes.md) |
| Define a collection and read it through the APIs | [Development guide](docs/development.md) |
| Add a plugin | [Plugin contracts](docs/plugin-architecture.md) |
| Run or extend the CLI | [CLI reference](docs/configuration/cli.mdx) |
| Maintain an existing installation | [Compatibility](docs/project/COMPATIBILITY.md) |
| Submit a change | [Contributor workflow](CONTRIBUTING.md) and [private security reporting](SECURITY.md) |
| Review a contribution | [Design](docs/design.md), [architecture](docs/architecture.md), [tests](docs/testing.md) and [delivery gates](docs/roadmap.md) |

## Attribution

This project builds on independently maintained open-source software. Keep the [original copyright and MIT license](LICENSE.md) with redistributed copies. See the [compatibility guide](docs/project/COMPATIBILITY.md) for inherited package names and service boundaries.
