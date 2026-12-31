# Nextbase naming and migration

Nextbase CMS is developed on `development/nextbase-transformation`. Keep main stable and use the [ledger](TRANSFORMATION-LEDGER.md) to connect work with commits. Run `node scripts/check-nextbase-references.mjs` to verify reference paths, phase links and recorded commit trailers. Each phase row must point to its newest entry. In a checkout with the full transformation history, run `node scripts/check-nextbase-references.mjs --history` after committing to verify that every entry has a matching trailer. The default check permits shallow clones and in-progress entries. An untagged commit still needs human review.

## Existing applications

- Keep existing `payload` and `@payloadcms/*` imports, peer ranges, CLI command names, environment keys and configuration filenames. A public namespace switch requires registry ownership verification, a tested migration tool and published compatible versions.
- Preserve cookies, stored documents, database schemas, editor node keys and API routes. The identity change requires no content migration.
- Defaults now use Nextbase CMS in page titles and social metadata. Override `admin.meta.titleSuffix`, `admin.meta.icons` and `admin.meta.openGraph` for site-specific branding. Existing `admin.components.graphics.Logo` and `Icon` overrides take priority.
- Keep the existing graphic export names for consumers. The bundled fallback artwork changes. Sites that need a fixed visual identity should provide their own assets.

## Adopting the starter changes

1. Back up the database and uploaded files. Apply source changes on a separate branch. Rehearse the upgrade using an isolated database.
2. Preserve existing account emails and sign-in settings. The revised username belongs to the development fixture. Never seed an existing site to rename content. Inspect earlier sample accounts and revoke access that is no longer needed.
3. Set the desired email sender, public site name and social metadata. Review stored navigation, form sender addresses and media separately. New defaults do not overwrite them.
4. Verify preview, published routes, authenticated and anonymous API access, media delivery and order access where applicable. Disable sample setup before deployment.
5. Update any inventory consumers to look for `nextbase-sboms-<version>.zip`. To roll back, restore the previous application build and its compatible configuration. If migrations changed persistent data, use the rehearsed database and media recovery procedure.

## Release ownership

Do not publish to inherited registry scopes or send release events to inherited service accounts. Verify the project repository, release tokens, issue destinations, advisory contact, package names and provenance settings before enabling distribution. Preserve [attribution](../../LICENSE.md).
