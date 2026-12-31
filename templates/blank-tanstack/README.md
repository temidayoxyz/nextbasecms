# Nextbase CMS with TanStack Start and MongoDB

This starter registers Users, Media, Folders and Tags in [the CMS configuration](src/nextbase.config.ts). Review [collection access](src/collections) before inviting editors.

## Start locally

1. Use the Node.js version supported by [package.json](package.json) and run `pnpm install` from the generated project.
2. Copy [.env.example](.env.example) to `.env`. Set `DATABASE_URL` to a separate MongoDB development database. Set `NEXTBASE_SECRET` to a unique random value and keep it out of Git.
3. Run `pnpm dev`. Open `/admin` on the Vite origin printed in the terminal and create the first administrator.
4. Upload a test image to Media and check the folder and tag collections.

## Before deployment

Run `pnpm generate:types` after schema changes and `pnpm generate:importmap` after changing admin components. Review the generated files. Run `pnpm lint` and `pnpm build` before starting the production server with `pnpm start`.

Use separate database credentials for production and restrict access to the application host. Configure persistent storage for uploads if the host discards its local filesystem on redeploy.
