# Nextbase CMS with Next.js and PostgreSQL

This starter registers Users and Media in [the CMS configuration](src/nextbase.config.ts). Review [collection access](src/collections) before inviting editors.

## Start locally

1. Use the Node.js version supported by [package.json](package.json) and run `pnpm install` from the generated project.
2. Copy [.env.example](.env.example) to `.env`. Set `DATABASE_URL` to a separate PostgreSQL development database. Set `NEXTBASE_SECRET` to a unique random value and keep it out of Git.
3. Run `pnpm dev`. Open `/admin` on the Next.js origin printed in the terminal and create the first administrator.
4. Upload a test image to Media and verify it remains available after restarting the app.

## Before deployment

Run `pnpm generate:types` after schema changes and `pnpm generate:importmap` after changing admin components. Review the generated files. Run `pnpm lint` and `pnpm build` before starting the production server with `pnpm start`.

Review and test database migrations on a disposable copy before applying them to production. Back up the database first. Configure persistent storage for uploads if the host discards its local filesystem on redeploy.
