# Workspace namespace migration

The project owner approved a breaking migration of the entire workspace. Core is now `nextbase`. Extensions use `@nextbasecms/*`. The CLI, configuration, generated types, request property, local API and environment variables use the new root name. Keep this dependency graph local until ownership and release provenance are verified. Distribution under a public namespace is a separate action.

The CLI copies examples and templates from this checkout by default. For remote downloads set `NEXTBASE_STARTER_REPOSITORY` to a trusted GitHub owner/repository and select a revision with `--branch`. A packaged CLI outside the workspace needs that source configured.

## Upgrade

1. Pin the previous revision and back up application configuration, databases and media. Use an isolated copy for verification.
2. Link all workspace packages together. Update imports and augmentations, change the configuration alias to `@nextbase-config`, rename the config file to `nextbase.config.ts` and regenerate types. Use `getNextbase` and `req.nextbase`.
3. Map settings to the new `NEXTBASE_` prefix. Preserve secret values and configure cloud endpoints explicitly. The optional Content API test adapter requires a compatible local source checkout.
4. Compare schemas on the copy before starting the application. Provide explicit mappings for internal collections, version tables, editor nodes and relationship fields. Verify existing records, permissions and media. The encryption context changes as well. Re-encrypt stored secrets through the old and new application APIs in a controlled migration before retiring the old build. Plan for new cookies and reauthentication. Do not point a fresh schema at a production database.
5. Run the website checks for SQLite and PostgreSQL and verify the signed-in preview. For rollback restore the previous build with its matching settings and database snapshot.

An alias-only transition would retain the old package graph. The complete rename intentionally drops source compatibility. Historical Git objects and distributed MIT notices retain attribution.
