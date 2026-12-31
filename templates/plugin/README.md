# Nextbase CMS plugin starter

Run `pnpm install` and `pnpm dev` in the generated package. The [development app](dev/nextbase.config.ts) registers `myPlugin` so you can check changes in the admin panel. Replace the placeholder package name in imports and component paths if you copied the starter by hand.

## Configure the plugin

Pass `myPlugin({ collections: { posts: true } })` in the application's plugins array to add the `addedByPlugin` sidebar field to an existing posts collection. Use the slugs registered by your app.

The [entry point](src/index.ts) also creates `plugin-collection`. Setting `disabled: true` retains the collection and configured fields for migration stability. It skips dashboard components and endpoint registration. Review access rules and data retention before removing any schema changes.

## Verify your changes

- Check the added field in the editor and save a document. Confirm unrelated collections have no new field.
- Restart with the plugin disabled. Verify stored values remain readable and dashboard additions disappear.
- Run `pnpm test` against an isolated test database and `pnpm build` to produce types and distributable files. Check both client and server imports in a consuming app.
