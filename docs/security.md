# Security baseline

On 2026-12-30, `pnpm audit --prod --audit-level high` exited 1. The registry reported 65 advisories across workspace dependency paths (11 low, 30 moderate, 23 high and one critical). The results describe the lockfile, not demonstrated runtime exposure.

| Path | Registry finding | Required verification |
| --- | --- | --- |
| oxlint-config → Vitest ESLint plugin → Vitest → mocker → Vite | Critical GHSA-p4f5-76q4-ffq7 and high GHSA-587h-7wmj-h5pm | Check patched Vite 8.3.7 or later against test and tooling peers. Keep development servers private. |
| create-payload-app → tar | Multiple high advisories including GHSA-7c32-79xj-j3jp | Test tar 8.0.2 or later against example and template extraction and supported Node versions. |
| UI → Monaco → DOMPurify | High GHSA-hrxw-jjj6-2g2j | Verify the installed and bundled sanitizer versions and editor compatibility with 3.5.0 or later. |

Recheck the production graph and the full graph after lockfile changes. Record residual paths and test evidence before release. Never infer an application compromise from an advisory count.

## Release gates

- Exercise authenticated and anonymous reads, field restrictions and writes across all transports, including draft preview and relationship population.
- Treat plugins as trusted server code. Review hooks, credentials, tenant scoping and external requests before installation.
- Verify upload type and size validation, path handling, private storage and cleanup. Test restore on a disposable copy before a schema migration.
- Review generated browser bundles for server-only configuration. Keep credentials and customer data out of fixtures, logs and screenshots.
- Track unresolved findings in the [ledger](project/TRANSFORMATION-LEDGER.md). This baseline does not constitute a completed security review.
