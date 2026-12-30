# Nextbase CMS website

Build a publication with a Next.js frontend, a configurable dashboard and a shared content API. This starter is maintained in the Nextbase CMS workspace and derives from the MIT-licensed Payload website template. Its dependencies use the workspace's compatible package names.

## Quick start

Use Node 24.22.3 and pnpm 11.28.6. The default database is MongoDB. For SQLite or PostgreSQL, append `--db=sqlite` or `--db=postgres` to the creation command. From the repository root run the following commands.

```sh
pnpm run create:nextbase press
pnpm install
```

Check `sites/press/.env` and start the selected database service if needed. Run the generation commands under [Development](#development) in the new site directory. Run `pnpm --filter @sites/press dev`. Open `/admin` on the printed local URL, create your first account and sign in. Keep registration private until this step is complete. To use the template in place, create a private `.env` from `.env.example` in this directory and run `pnpm dev` here instead.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | MongoDB connection for this site. Use separate databases for tests and production. |
| `PAYLOAD_SECRET` | Private, persistent authentication secret. Changing it affects active sessions. |
| `PREVIEW_SECRET` | Independent secret for authenticated previews. Treat preview links as private. |
| `CRON_SECRET` | Independent secret for the scheduled task runner. Keep it out of client code. |
| `NEXT_PUBLIC_SERVER_URL` | Public origin including scheme and port, without a trailing slash. |
| `NEXT_PUBLIC_SITE_NAME` | Public title and default social metadata. Replace the artwork in `public/` when rebranding. |
| `NEXTBASE_CACHE_NAMESPACE` | Non-secret identifier for the current dataset. Change when switching databases or restoring a backup at the same origin. Set the same value at build and runtime and rebuild static pages. Never put credentials here. |
| `NEXTBASE_SITE_THEME` | Public theme, either `studio` or `journal`. |
| `NEXTBASE_PREVIEW_THEME` | Optional alternative for draft mode. |
| `NEXTBASE_ENABLE_SEED` | Set to `true` only during [local sample setup](#seed). |

The scaffolder generates three distinct secrets. When setting up manually, generate each value separately with a secure random generator. Never commit `.env`. A database connection string alone cannot switch database engines. Changing the adapter also requires package, configuration, type and migration changes.

## First publication

1. In **Pages**, create a page named Home, set its slug to `home`, choose a hero and add a content block. The starter shows a temporary introduction until this page is available.
2. Save a draft and preview it. Check desktop and mobile layouts. Preview requires an active editor session and the configured secret.
3. Publish and visit the home page in a signed-out browser. Verify the page title, social image and internal links.
4. Create categories, upload media with alternative text and write a post. The Lexical editor supports structured text, lists, quotes and tables. Add related posts and review the SEO fields.
5. Use **Header** and **Footer** to manage site navigation. Check search and any redirects after changing slugs.

The starter trusts signed-in users as editors. Define separate roles before inviting people with different privileges. Media in `public/media` is public. Use a private storage adapter and access checks for restricted files.

### Seed

Enable sample content only on a new, disposable development site. Restart the server and choose **Add sample content to this empty site** on the dashboard. The active editor becomes the author. The action adds bundled images, three posts, two pages, six categories, one form and navigation. It refuses existing content and populated navigation. It never creates another login. Production disables the endpoint.

Run setup once with no other editors active. Database and storage writes can partially succeed. Inspect the logs and existing records after any failure. Remove the opt-in flag and restart the server after setup.

## Development

Start in `src/payload.config.ts`. Collection definitions live in `src/collections`, reusable page sections in `src/blocks`, extension registration in `src/plugins` and the theme registry in `src/themes`. The public and admin routes are under `src/app`. Keep generated types and the import map synchronized.

```sh
pnpm exec nextbase generate:types
pnpm exec nextbase generate:importmap
pnpm exec nextbase --help
```

Run `pnpm run test:int` and `pnpm run test:e2e` with disposable test data. The browser configuration expects a development site on port 3000. Keep its database and uploads separate from editorial work.

## Deployment

Build from the workspace with the site's environment available. The frontend reads content during static generation. Provide database connectivity, writable persistent storage or a configured external adapter, and a working mail provider for account recovery. Keep development sample setup disabled.

Run `pnpm run build` in the site directory, then `pnpm start` on the target host. Configure a job runner for scheduled publishing. Confirm worker authorization, job completion, search indexing and cache revalidation using a test publication. On multiple instances, coordinate cache invalidation and use storage visible to every instance.

Back up the database and media together before changing schemas or adapters. Test a restore in isolation, review migrations and verify public and authenticated reads before switching traffic. Keep the previous build and compatible data snapshot available for rollback. Consult the repository's security report and release gates before deploying this development preview.
