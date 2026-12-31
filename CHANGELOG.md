# Nextbase CMS changelog

## Unreleased development preview

This branch is derived from the inherited 4.0.0-beta.15 workspace. It has no independent package release yet. See the [ledger](docs/project/TRANSFORMATION-LEDGER.md) for commit-level evidence.

### Editors

- The admin defaults to Nextbase titles, graphics and share images. Existing custom graphics and metadata overrides remain available.
- The sidebar adds direct dashboard and command palette access. Collection tables adjust row height for smaller screens.
- Website posts support lists, quotations, tables and inline formatting. The first publication of a page records a date without replacing a manually selected date.
- Media search includes filenames and alternative text. Media blocks support native audio and video controls.
- Publishing a new slug refreshes the old and new URLs. Redirects handle string and numeric document IDs. Review the [editor workflow](docs/project/EDITORIAL-WORKFLOW.md) before moving public pages.

### Developers

- Use `pnpm run create:nextbase` for a local workspace site with MongoDB, SQLite or PostgreSQL. Run `pnpm exec nextbase` inside the generated site. Existing CLI and package names remain available.
- Plugins may declare prerequisite slugs. Configuration resolves these before invoking plugins. The website starter registers recent content widgets using the generated collection query type.
- Studio and Journal use the same content model. Set the public site identity and select an optional draft preview theme using the [theme guide](docs/themes.md).
- The [website verification command](docs/testing.md) exercises disposable SQLite storage, access controls, sample content, publication and revision restore.

### Starter and release changes

- The dashboard sidebar supports keyboard navigation and restores focus after closing the mobile drawer. The development sign-in uses `dev@nextbase.test`. Existing accounts in other databases retain their addresses.
- The website, Vercel website and store require `NEXTBASE_ENABLE_SEED=true` in development for sample setup. The store also requires an administrator. Setup refuses populated collections and navigation. It no longer clears data or supplies a shared demo password.
- Starter marks, social artwork, help links and sample media are bundled locally. The default email sender uses an example domain. Configure a verified sender before enabling delivery.
- Local CLI scaffolding skips installed dependencies and build output. Downloaded projects use the selected archive folder. The release inventory archive name is now `nextbase-sboms-<version>.zip`. Update any external artifact consumers before the first release.

### Upgrade notes

Starter changes apply to newly generated sites. Merge relevant source changes into existing sites deliberately. Back up persistent content and uploads before changing adapters. Review the [compatibility guide](docs/project/COMPATIBILITY.md).

Sample setup now requires explicit development opt-in and an empty site. Existing demo accounts are left untouched. Review access and revoke obsolete accounts. Draft preview requires a nonempty secret and a signed-in editor. Public queries honor collection access policies.

Core usage reporting now requires explicit opt-in. Set `NEXTBASE_TELEMETRY_DISABLED=true` to disable it across environments even when configuration opts in.

The production and workspace dependency audits pass the high threshold. See the [security report](docs/security.md) for remaining advisories and integration checks. This preview has no independent registry release.
