# Verification record

## Namespace release check

The renamed workspace passed the frozen install and the SQLite and PostgreSQL website suites. The production run built 20 tasks, verified 17 dependency entry points and generated 13 pages. The follow-up cold build generated all 13 pages without warnings after the config, migration and telemetry path fixes. Check the build log for tracing warnings on future releases.

The populated production check verified that visitors could read the published page through REST and GraphQL. The draft returned 404 and was absent from the sitemap. Anonymous requests for users and preview access returned 403. The dashboard passed automatic sign-in, keyboard navigation and responsive checks at 320, 400, 768, 1024 and 1440 pixels.

Use `node scripts/check-nextbase-brand.mjs` to scan tracked paths and content. Run `node scripts/check-nextbase-references.mjs --history` in a full checkout to match ledger entries to commits.

## Storage provider verification

Use Node 24 from the repository root. The provider suite uses provider doubles and local fixtures. The second command starts a temporary Wrangler R2 bucket with remote bindings and persistence disabled.

```sh
pnpm exec vitest run --project unit packages/storage-azure/src packages/storage-gcs/src packages/storage-r2/src packages/storage-s3/src packages/storage-vercel-blob/src packages/plugin-cloud-storage/src --maxWorkers=2 --testTimeout=30000
node --import tsx scripts/check-nextbase-r2.mjs
```

On 2026-12-31 all 166 cases across 30 files passed. The R2 emulator also preserved metadata and the exact slice of a pooled buffer, replaced the object and deleted it. These checks do not establish cloud credentials, network reachability, deployed bucket policies or live provider billing behavior.

### Live object checks

Copy [the settings template](../.env.live.example) to the ignored `.env.live` file. Use existing test buckets or containers that allow writing, reading and deleting objects under `nextbase-verification/`. Google credentials can come from Application Default Credentials. Keep key files outside the checkout. Vercel requires a public test store.

Run the first command for a local settings check. Run the second only for authorized targets, keeping just the provider names to test.

```sh
node --env-file=.env.live --import tsx scripts/check-nextbase-live-storage.mjs
node --env-file=.env.live --import tsx scripts/check-nextbase-live-storage.mjs --live s3 r2 azure gcs vercel
```

Each live check uploads a short text file at a random path, compares its bytes and attempts deletion even on a read failure. A failed run reports the path for cleanup. The R2 check uses the S3-compatible API. The local emulator separately exercises the Workers binding. A successful delete request does not guarantee immediate CDN eviction or removal of prior object versions.

## Windows baseline

Run `pnpm exec vitest run --project unit packages/nextbase/src --maxWorkers=3` from the root after building dependencies. On 2026-12-30 with Node 25.2.1 and pnpm 11.28.6, 144 of 149 files passed. There were 1,899 passing tests and nine failures. A second run with JSON reporting reproduced the failed cases.

| Core suite under packages/nextbase/src | Failures | Observation |
| --- | --- | --- |
| cli/index.spec.ts | 4 | Child processes never printed SCRIPT_STARTED. Check built CLI resolution and stderr. |
| uploads/deleteAssociatedFiles.spec.ts | 2 | Windows denied creating file and directory symlinks. |
| uploads/fileVersioning/localStorage.spec.ts | 1 | Directory symlink fixture failed with EPERM. |
| uploads/fetchAPI-multipart/processMultipart.spec.ts | 1 | Temporary write rejected with ENOENT where the test expects ENOTDIR. |
| uploads/generateFileData/index.spec.ts | 1 | The stylesheet upload file descriptor differed. Check path separators. |

Retain symlink protection tests and rerun on a capable host. Compare failures by suite and assertion before calling a change a regression. Repeat on the pinned Node version. The baseline excludes other packages, integration, browser, accessibility, production and fresh installation checks. For those workflows follow [AGENTS.md](../AGENTS.md) and record results per change.

## Node 24 follow-up

On Windows on 2026-12-31, Node 24.22.3 passed 1,911 of 1,912 tests across 149 files with no pending tests.

```sh
pnpm exec vitest run --project unit packages/nextbase/src --maxWorkers=2 --testTimeout=30000
```

The CLI cases passed with the longer timeout. Windows returned EPERM during file symlink creation in `uploads/deleteAssociatedFiles.spec.ts`, before deletion ran. Keep this case enabled. On a host supporting file symlinks, run `pnpm exec vitest run --project unit packages/nextbase/src/uploads/deleteAssociatedFiles.spec.ts` and verify the link disappears and its target survives.

## Local preview

The Next development harness accepts `NEXTBASE_DEV_HOST=127.0.0.1` to bind only to the local IPv4 interface. Keep the auto-login test server private. Use a disposable database, separate from any real site. The test harness may initialize or reset fixtures.

```powershell
$env:NEXTBASE_DEV_HOST = '127.0.0.1'
$env:PORT = '3179'
$env:NEXTBASE_DATABASE = 'sqlite'
$env:SQLITE_URL = 'file:./nextbase-preview.db'
$env:NEXTBASE_DROP_DATABASE = 'false'
pnpm run dev _community --no-seed
```

Open `http://localhost:3179/admin` after compilation. If no account exists, register a local test user. The community configuration contains Posts, Media, Users and Menu. Use the website starter for Pages and Categories. SQLite generates numeric IDs while the tracked community types use MongoDB string IDs.

## Isolated website checks

On Node 24.22.3 run `pnpm run check:website` from the repository root. The script loads the real starter configuration, swaps in an in-memory SQLite adapter before initialization and directs uploads to a disposable directory. It checks anonymous refusal, creation as an authenticated editor, expected record counts and refusal to overwrite an initialized site. The same run covers upload collisions, metadata updates, publication, revision restore, search taxonomy order, scoped bulk edits and paginated public reads. It never connects to the configured MongoDB service. Run the starter's integration suite separately against a disposable MongoDB instance for adapter-specific behavior.

### Disposable PostgreSQL

From the repository root run `node scripts/check-nextbase-postgres.mjs` with Node 24, Docker running and the `postgres:17-alpine` image already cached. The script runs the same website assertions against an empty PostgreSQL database on a random loopback port. It generates a temporary password, keeps data in memory and stops the auto-removing container after the test process exits. It does not use an existing application database.

## Website consumer types

Build the website dependencies with `pnpm exec turbo build --filter "website^..."` and run `node scripts/check-nextbase-site-types.mjs` from the root. This checks the site with the declared TypeScript compiler and maps workspace exports, including wildcard UI imports, to built declarations. Rebuild before checking changed package APIs. The temporary project extends the starter configuration and retains its strictness settings.

This models a consuming application. It does not replace the direct source check or individual package checks. The source check applies site-specific generated types to package internals and resolves multiple Next.js peer sets. Record those results separately.

## Production website verification

Use a clean commit and Node 24.22.3. Rebuild dependencies after changing their source. The staging command verifies package entry points and copies compiled output into a new temporary local clone with release exports. It leaves manifests in your development checkout unchanged. It cannot tell if an existing dist file is stale.

```sh
pnpm exec turbo build --filter "website^..." --filter "@nextbasecms/db-sqlite"
node scripts/stage-nextbase-website.mjs sqlite --check
node scripts/stage-nextbase-website.mjs sqlite
```

In the printed checkout, install dependencies and create a disposable site. The second installation links the new workspace. Use the generated local database URL and keep the generated secrets private.

```sh
pnpm install --ignore-scripts --no-frozen-lockfile
pnpm run create:nextbase demo-sqlite --db=sqlite
pnpm install --ignore-scripts --no-frozen-lockfile
cd sites/demo-sqlite
pnpm exec nextbase generate:types
pnpm exec nextbase generate:importmap
```

Initialize the database before prerendering. Start the site locally in development with `pnpm exec next dev -H 127.0.0.1`, visit the admin and create the first user. Stop that process before `pnpm run build`. Check compilation, strict types, prerendering and sitemap generation. Keep first-user registration on loopback. Discard the temporary checkout after verification. A staged workspace build does not check registry tarball contents or a deployment provider.

From the built disposable site, run `node ../../scripts/check-nextbase-production.mjs` with loopback port 3182 free. It starts a temporary production process, checks public routes, anonymous access restrictions, sitemap XML and a missing URL, then stops its own server. Use an empty installation so the missing URL is unclaimed.

### Publication fixture

For a populated run, use a separate database and set `NEXTBASE_CACHE_NAMESPACE` to a unique non-secret name before building. In the starter, create a published page with slug `verify-published` and an unpublished draft with slug `verify-draft`. Leave the other page records empty. Keep the same database, public URL and namespace at runtime. Rebuild, then run the production check with `NEXTBASE_VERIFY_PUBLICATION=1`.

It expects one public page through REST and GraphQL, a published URL with matching canonical and Open Graph metadata, a 404 for the draft and a pages sitemap containing only the published record alongside default navigation. If you switch datasets at the same origin, change the namespace and rebuild to avoid reusing earlier cached results.
