# Nextbase CMS starter source

Use this directory as the starting point for a new Next.js template. The [CMS configuration](src/nextbase.config.ts) registers [Users and Media](src/collections) and connects to MongoDB.

## Prepare a new starter

1. Copy the source without installed packages, environment files or build caches. Choose a project name and review [package scripts](package.json).
2. Install dependencies with `pnpm install`. Copy [.env.example](.env.example) to `.env`. Set a unique `NEXTBASE_SECRET` and point `DATABASE_URL` at a development database.
3. Start `pnpm dev`, open `/admin` and create the first user. Verify a file upload before customizing the Media collection.
4. Regenerate types and the import map after changing schema and components. Update the [tests](tests) and replace this guide with instructions for the finished starter.

Before sharing, check that no credentials or uploaded files are included and that installation works in a fresh directory.
