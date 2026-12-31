# Security baseline

On 2026-12-30, `pnpm audit --prod --audit-level high` exited 1. The registry reported 65 advisories across workspace dependency paths (11 low, 30 moderate, 23 high and one critical). The results describe the lockfile, not demonstrated runtime exposure.

| Path | Registry finding | Required verification |
| --- | --- | --- |
| oxlint-config → Vitest ESLint plugin → Vitest → mocker → Vite | Critical GHSA-p4f5-76q4-ffq7 and high GHSA-587h-7wmj-h5pm | Check patched Vite 8.3.7 or later against test and tooling peers. Keep development servers private. |
| create-nextbase-app → tar | Multiple high advisories including GHSA-7c32-79xj-j3jp | Test tar 8.0.2 or later against example and template extraction and supported Node versions. |
| UI → Monaco → DOMPurify | High GHSA-hrxw-jjj6-2g2j | Verify the installed and bundled sanitizer versions and editor compatibility with 3.5.0 or later. |

Recheck the production graph and the full graph after lockfile changes. Record residual paths and test evidence before release. Never infer an application compromise from an advisory count.

## Dependency remediation checkpoint

The regenerated pnpm lockfile resolves the scaffolder to tar 8.2.3, the UI sanitizer to DOMPurify 3.5.0 and the direct Vite pins to 8.3.7. A frozen install with lifecycle scripts disabled succeeded. A repeat production audit reported 18 advisories (one low and 17 moderate), down from 65. No production high or critical advisory remained in that run.

The full audit still reported 101 findings, including three critical and 35 high. Transitive development paths include the TanStack tooling graph, MongoDB test tooling, Cloudflare test harness, XML parser, node-gyp and old Miniflare dependencies. These remain release review items. Audit results are snapshots and should be rerun on the target lockfile.

## Development tooling update

The next frozen install updated the MongoDB test harness, form-data, node-gyp and selected XML parser, bundler and WebSocket dependency paths. The MongoDB adapter passed its TypeScript check. The full audit fell to 84 findings (11 low, 44 moderate, 29 high, zero critical). The production graph stayed at one low and 17 moderate. The high findings still block a clean full audit. A successful adapter type check does not establish runtime compatibility with the downloaded database binary.

## Registry refresh on 2026-12-31

The release rerun reported five high production advisories across two packages. Workspace overrides now resolve `ws` to 8.23.4 and `js-yaml` to 4.3.3. The corresponding lockfile diff affects these two packages and their consumers.

| Scope | Low | Moderate | High | Critical |
| --- | ---: | ---: | ---: | ---: |
| Production before patch | 4 | 20 | 5 | 0 |
| Production after patch | 4 | 20 | 0 | 0 |
| Full workspace after patch | 14 | 48 | 29 | 0 |

The production high threshold passed. The full workspace only passed at the critical threshold. A release review still needs to assess the remaining paths. These counts reflect the checked lockfile and registry response at the time of the run. Restart long-lived processes after installation to load new dependency versions.

## Test tooling review

The remaining high findings traced to three development paths under the test workspace. The legacy Miniflare D1 and shared packages had no source imports and were removed. The Cloudflare adapter moved to 1.20.2. The test-only Figma integration now resolves its archive dependency to tar 8.2.3. Check archive extraction and the R2 harness before relying on these changes in a release.

The refreshed full workspace audit reported 28 moderate and four low findings. Production stayed at 20 moderate and four low. Both `pnpm audit --audit-level high` and `pnpm audit --prod --audit-level high` exited successfully. This does not clear the remaining advisories. The workspace peer report still includes a mismatch between Wrangler and the installed Workers types.

## Release gates

- Exercise authenticated and anonymous reads, field restrictions and writes across all transports, including draft preview and relationship population.
- Treat plugins as trusted server code. Review hooks, credentials, tenant scoping and external requests before installation.
- Verify upload type and size validation, path handling, private storage and cleanup. Test restore on a disposable copy before a schema migration.
- Review generated browser bundles for server-only configuration. Keep credentials and customer data out of fixtures, logs and screenshots.
- Track unresolved findings in the [ledger](project/TRANSFORMATION-LEDGER.md). This baseline does not constitute a completed security review.

## Website sample data

The [starter setup](../templates/website/README.md#seed) requires a development environment, explicit opt-in and a signed-in editor. The endpoint returns 404 when disabled, 403 for anonymous requests when enabled and 409 when the site already contains content. It uses the editor’s access checks, bundled media and account. Earlier versions could create a demo login. On upgraded sites, review existing users, revoke obsolete sessions and remove unused demo access after transferring authorship. The update leaves existing records unchanged.
