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

### Upgrade notes

Starter changes apply to newly generated sites. Merge relevant source changes into existing sites deliberately. Back up persistent content and uploads before changing adapters. Review the [compatibility guide](docs/project/COMPATIBILITY.md).

Sample setup now requires explicit development opt-in and an empty site. Existing demo accounts are left untouched. Review access and revoke obsolete accounts. Draft preview requires a nonempty secret and a signed-in editor. Public queries honor collection access policies.

Core usage reporting now requires explicit opt-in. Set `PAYLOAD_TELEMETRY_DISABLED=true` to disable it across environments even when configuration opts in.

Production dependency audit results improved, with outstanding development advisories and integration checks documented in the [security report](docs/security.md). No production release is declared.
