# Nextbase CMS on Vercel with PostgreSQL

This Next.js starter includes Users and Media. Inspect [the CMS configuration](src/nextbase.config.ts) before connecting a database or storage account.

## Local development

1. Install the generated project dependencies with `pnpm install`. Copy [.env.example](.env.example) to `.env`.
2. Point `POSTGRES_URL` at an isolated PostgreSQL database. Generate a unique `NEXTBASE_SECRET` and keep it stable across restarts.
3. Connect a development Blob store and set `BLOB_READ_WRITE_TOKEN` on the server.
4. Run `pnpm dev`, open `/admin` and create the first administrator. Upload an image and confirm the file is available after a restart.

## Deploy your project

Use your own repository as the deployment source. Configure separate database and Blob credentials for preview and production. Keep secret values out of client variables and logs.

The `pnpm ci` script applies migrations before building. Review migrations and back up the database before using it. Run `pnpm build` for a build without that migration step. Verify sign-in, uploads and anonymous access after deploying.
