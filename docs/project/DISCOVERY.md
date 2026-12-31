# Nextbase discovery report

## Provenance and environment

The initial checkout at `D:/Codebase/nextbasecms` was a shallow clone on main at `e2ef403`. The only local changes were the four approved reference files. Commit `c3991bb` preserved them on `development/nextbase-transformation`. The upstream remote still names nextbasecms/nextbase. Keep releases and pushes disabled until a project-owned destination and credentials are confirmed. Preserve the MIT attribution in [LICENSE.md](../../LICENSE.md).

This Windows machine had Node 25.2.1, pnpm 11.28.6 and an installed dependency tree. The repository pins Node 24.22.3. Existing build output and a local SQLite file do not establish a clean install. Use isolated test data.

## Dependencies and execution

Run `node scripts/nextbase-inventory.mjs` from the root to see each member's runtime adjacency list. At c3991bb, 10,485 tracked files covered 53 pnpm members with 167 distinct external direct runtime and optional dependencies across members. The scan excludes the root, development and peer edges. No cycle appeared in that graph. This does not rule out import cycles.

- pnpm links packages, tools, test and four templates. Turbo's default core build excludes plugins, storage providers and templates. Build selected extensions and starters separately before release.
- The Next.js adapter depends on GraphQL, translations and UI. Core and UI each depend on translations. Keep server modules out of browser bundles. Check the production export map after changing boundaries.
- The UI already uses Floating UI, Faceless UI, dnd-kit, React Select, Sonner and custom icons. Test these controls in context before introducing another library.
- The [architecture map](../architecture.md) assigns ownership. Review optional plugins and website templates separately from the CMS engine.

## Feature evidence and validation gaps

| Capability | Source evidence | Next verification |
| --- | --- | --- |
| Content | `templates/website/src/collections` defines Pages, Posts, Categories, Users and Media | Create, relate, filter and bulk edit as users with different access |
| Admin | `packages/ui/src/widgets` contains Activity, CollectionCards, CollectionQuery and UploadDropzone | Validate permission filtering, empty states and keyboard behavior |
| Editor | `packages/richtext-lexical/src/features` includes blocks, headings, lists, links, upload, tables and converters | Round-trip stored content through edit, autosave, preview, publish and restore |
| Identity and access | `test/auth`, `test/auth-session`, `test/access-control` and `test/field-access-context` | Test sessions, denied reads and writes through REST, GraphQL and Local API |
| Media and versions | `test/uploads`, `test/file-versioning` and `test/versions` | Verify safe filenames, storage cleanup and rollback |
| Extensions | `test/plugins`, provider suites and framework adapters | Verify dependency order, disabled plugins and tenant isolation |

Source presence alone does not verify an end-to-end workflow. See the [risk register](../security.md), [identity audit](BRANDING-AUDIT.md) and [roadmap](../roadmap.md).
