# Nextbase CMS with TanStack Start on Cloudflare

This starter uses D1 for records and R2 for media. Keep the binding names `D1` and `R2` in [wrangler.jsonc](wrangler.jsonc) aligned with the [CMS configuration](src/nextbase.config.ts). Replace the sample resource names and IDs with those for the intended environment before any remote operation.

## Local preview

1. Run `pnpm install` in the generated project. Copy [.dev.vars.example](.dev.vars.example) to `.dev.vars` and set a private `NEXTBASE_SECRET`. Keep the local file out of source control.
2. Leave `NEXTBASE_CLOUDFLARE_REMOTE` unset for local work. Run `pnpm generate:types` after changing bindings or schema.
3. Run `pnpm dev` and open `/admin`. Create an account and upload a test file. Check that both the record and the file remain available after restarting.
4. Use `pnpm preview` to build and inspect the Vite preview. Confirm the active bindings before writing data.

## Release

Keep staging and production resources separate. Check the account, database ID, bucket, secrets and migration history before deployment. Back up D1 and test the migration on a separate database.

The [deployment scripts](package.json) can change remote data. The deploy script builds the application, applies database migrations and invokes Wrangler. A failed deployment can leave the database ahead of the application. Check migration state before retrying or restoring a previous Worker.
