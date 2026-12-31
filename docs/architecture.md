# Nextbase CMS architecture

Apply this standard to every feature. The paths describe the current repository. The [approved namespace migration](adr/nextbase-namespace.md) defines the new public contracts. Keep them stable unless another breaking change is authorized. Follow the [design standard](design.md) for interfaces and record decisions in the [ledger](project/TRANSFORMATION-LEDGER.md).

## Ownership and dependency direction

| Responsibility | Owner and boundary |
| --- | --- |
| Configuration, content models and operations | [Core](../packages/nextbase/src) owns collections, globals, fields, validation, hooks, authentication and access checks. Keep domain rules independent of any rendering framework. |
| Persistence | Core defines the adapter contract. [PostgreSQL](../packages/db-postgres), [SQLite](../packages/db-sqlite) and [MongoDB](../packages/db-mongodb) own database details. Share SQL behavior in [Drizzle](../packages/drizzle) where appropriate. |
| APIs and application integration | The Local API exposes core operations. Route REST requests through the framework integration and [GraphQL](../packages/graphql) through its schema and resolvers. Keep transport parsing and response formatting at the edges. |
| Administration | [Next.js integration](../packages/next) composes routes and views. [UI](../packages/ui) owns reusable controls, form integration and theme tokens. [Translations](../packages/translations) owns core messages. |
| Editing and media | [Lexical](../packages/richtext-lexical) owns editor features and serialization. Core owns upload rules. [Cloud storage](../packages/plugin-cloud-storage) and provider packages handle external storage. |
| Extensions and presentation | Plugins extend configuration through public contracts. Keep optional features removable. Site templates own public presentation. Keep site styles isolated from admin themes. |
| Developer tools | Core CLI, [scaffolding](../packages/create-nextbase-app) and [codemods](../packages/codemod) own generation and migration workflows. Change generators at their source. |

Dependencies point from integrations and extensions toward shared contracts. Use public named exports across packages. Keep database clients, secrets and privileged operations on the server. Import client components through the designated client entry point. Avoid circular dependencies, process-wide request state and duplicate types.

## Editorial workspace

The website generator defaults to PostgreSQL. Existing installations and explicitly selected adapters keep their configuration. Supply the database connection through `DATABASE_URL` in the site environment. Never reuse a live database for fixture checks.

Nextbase Editor is a preset of the Lexical integration. Keep its document JSON canonical and use the existing field, version, media and publishing APIs. The dashboard must respect the signed-in editor's access and query only enabled collections. See the [workspace decision](adr/editor-workspace.md).

## Feature review

1. Identify the owning operation, existing utilities, callers and affected public contracts. For consequential changes such as replacing an editor or changing a plugin contract, document the decision, alternatives, compatibility and rollback in `docs/adr/` and link it in the ledger.
2. Validate inputs at runtime and keep generated TypeScript types aligned. For calls on behalf of a user, pass the authenticated user, preserve request context and explicitly set `overrideAccess: false`. Enforce collection and field access on the server. Check both allowed and denied paths.
3. Keep validation, filtering, pagination, sorting and error semantics consistent across applicable APIs. Build URLs with `formatAdminURL` and query strings with `qs-esm`. Document public behavior and update examples.
4. For persistence changes, review relationships, indexes, query cost and transaction boundaries. Prioritize PostgreSQL and SQLite verification while preserving supported adapters. Test migrations on existing data and document recovery before destructive schema changes.
5. Exercise the feature in the closest integration or end-to-end suite. Regenerate types after test config changes. Check production builds for server/client boundary changes. Record commands, outcomes, gaps and migration implications in the ledger.

For example, a new publishing restriction belongs in the shared server operation or access policy. The editor can explain the restriction, and REST, GraphQL and Local API tests should verify that the same user cannot bypass it through another entry point.
