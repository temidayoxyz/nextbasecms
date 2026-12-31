/**
 * Client dep-optimizer config used by `withNextbase`. Kept separate from the
 * SSR/RSC externalization config (`./external.ts`) so each concern stays small.
 */

/**
 * Packages we know contain Node-only code or top-level side effects requiring
 * Node APIs. Excluding them from the client optimizer prevents Vite from
 * walking into their main entries and trying to bundle server-only imports
 * for the browser.
 */
export const optimizeDepsExcludeDefaults: string[] = [
  'sharp',
  '@nextbasecms/ui',
  '@nextbasecms/tanstack-start',
  'nextbase',
  'pino',
  'pino-pretty',
  'busboy',
  'get-tsconfig',
  'ws',
  'croner',
  'prompts',
  'file-type',
  // Server-only SDKs used by `@nextbasecms/storage-*` adapters. Vite
  // sometimes walks these from the main package entry while scanning
  // workspace deps, and the browser sub-bundles do not expose the
  // server-only APIs (e.g. `BlobSASPermissions`), which crashes the dev
  // server with a `MISSING_EXPORT` error before any test runs.
  '@azure/storage-blob',
  // Preserve RSC client boundaries on storage admin upload handlers.
  '@nextbasecms/storage-azure',
  '@nextbasecms/storage-r2',
  '@nextbasecms/storage-vercel-blob',
  '@aws-sdk/client-s3',
  '@aws-sdk/s3-request-presigner',
  '@google-cloud/storage',
  // Packages whose admin component barrel re-exports `'use client'` modules
  // without carrying the directive itself. Pre-bundling one puts those modules
  // in the optimized dep chunk *and* in the `rsc` environment as client
  // references, which `@vitejs/plugin-rsc` warns about ("client component
  // dependency is inconsistently optimized") once per component. Barrels that
  // start with `'use client'` (e.g. `richtext-lexical`, `plugin-stripe`) don't
  // warn and stay pre-bundled. Only shows up in published installs; workspace
  // source is never pre-bundled.
  '@nextbasecms/plugin-cloud-storage',
  '@nextbasecms/plugin-ecommerce',
  '@nextbasecms/plugin-form-builder',
  '@nextbasecms/plugin-import-export',
  '@nextbasecms/plugin-multi-tenant',
  '@nextbasecms/plugin-search',
  '@nextbasecms/plugin-sentry',
  '@nextbasecms/plugin-seo',
  // Database adapters and their drivers. The client scan reaches them through the
  // Nextbase config (it follows server functions' `import('@nextbase-config')`
  // without TanStack's server-fn stripping), so Vite would pre-bundle the whole
  // driver for a browser that never loads it. Mongoose 9 has no browser build, so
  // that bundles `mongodb`, whose optional `@aws-sdk/credential-providers` peer —
  // when linked, as in the monorepo via `@nextbasecms/nextbase-cloud` — fails the
  // same `MISSING_EXPORT` way. Published installs reach the adapter packages;
  // the monorepo, which resolves them to source, reaches the drivers.
  '@nextbasecms/db-d1-sqlite',
  '@nextbasecms/db-mongodb',
  '@nextbasecms/db-postgres',
  '@nextbasecms/db-sqlite',
  '@nextbasecms/db-vercel-postgres',
  '@nextbasecms/drizzle',
  'mongodb',
  'mongoose',
]

/**
 * Transitive dependencies of `@nextbasecms/ui` and `nextbase` that need to be
 * pre-bundled for the client. Vite's auto-discovery doesn't reliably pick
 * these up because their parent packages are in `optimizeDeps.exclude`, so we
 * list them explicitly using the `parent > child` syntax.
 *
 * Each entry below fixes a specific late-discovery re-optimization: without it,
 * Vite discovers the dep *after* its initial crawl, forcing a full dep
 * re-optimization mid-session that 404s in-flight `.vite/deps/*` chunks and
 * remounts the admin (dropping client state). This is why the list can't simply
 * be deleted — it is the "complete first pass" for the admin's dep graph.
 */
export const optimizeDepsIncludeDefaults: string[] = [
  '@nextbasecms/ui > sonner',
  '@nextbasecms/ui > @faceless-ui/modal',
  '@nextbasecms/ui > @faceless-ui/window-info',
  '@nextbasecms/ui > @faceless-ui/scroll-info',
  '@nextbasecms/ui > @dnd-kit/core',
  '@nextbasecms/ui > @dnd-kit/sortable',
  '@nextbasecms/ui > @dnd-kit/utilities',
  '@nextbasecms/ui > react-datepicker',
  '@nextbasecms/ui > react-select',
  '@nextbasecms/ui > react-select/creatable',
  '@nextbasecms/ui > react-image-crop',
  '@nextbasecms/ui > @monaco-editor/react',
  '@nextbasecms/ui > date-fns',
  '@nextbasecms/ui > date-fns/transpose',
  '@nextbasecms/ui > @date-fns/tz/date/mini',
  '@nextbasecms/ui > uuid',
  '@nextbasecms/ui > use-context-selector',
  '@nextbasecms/ui > dequal',
  '@nextbasecms/ui > object-to-formdata',
  '@nextbasecms/ui > md5',
  'nextbase > pluralize',
  // `scheduler` is a transitive dep of `react-dom`, not a direct dependency of
  // the app, so a bare `'scheduler'` specifier fails to resolve from an isolated
  // install (`test/node_modules` built with `pnpm i --ignore-workspace`), where
  // it isn't hoisted to the top level. Path it through `react-dom` so the
  // optimizer resolves the exact copy the runtime loads.
  'react-dom > scheduler',
  // `@nextbasecms/ui` (in `optimizeDeps.exclude`) ships compiled output that the
  // React Compiler rewrote to `import { c } from 'react/compiler-runtime'`.
  // Because its parent is excluded, the optimizer never crawls in to discover
  // this entry, so Vite serves `react/compiler-runtime` raw. That file is
  // CommonJS (`module.exports = require(...)`), so the named `c` export can't be
  // statically extracted and every client component throws "does not provide an
  // export named 'c'". Pre-bundling it lets esbuild synthesize the named export.
  'react/compiler-runtime',
  // Transitive deps that Vite otherwise discovers *after* the initial crawl
  // (react-select pulls in @floating-ui at runtime; react-is is reached via
  // react-transition-group/prop-types; the default date-fns locale is loaded
  // through a dynamic `date-fns/locale/${key}` import). A late discovery forces
  // a full dep re-optimization mid-session, which 404s every in-flight
  // `.vite/deps/*` chunk ("Pre-transform error: file does not exist in the
  // optimize deps directory") and breaks the admin UI in CI cold starts.
  // Pre-bundling them keeps the first optimization pass complete.
  '@nextbasecms/ui > react-select > @floating-ui/dom',
  '@nextbasecms/ui > react-select > @floating-ui/dom > @floating-ui/core',
  '@nextbasecms/ui > react-select > prop-types > react-is',
  '@nextbasecms/ui > date-fns/locale/en-US',
  // Further late discoveries observed re-optimizing mid-run in CI cold starts
  // (see CI logs: "✨ new dependencies optimized: @dnd-kit/modifiers / zod /
  // dequal/lite"). The modular dashboard pulls in `@dnd-kit/modifiers` on first
  // render; form-state diffing reaches `dequal/lite` (a distinct entry point
  // from the already-listed `dequal`); client-side field validation reaches
  // `zod` *through `nextbase`* — it is `ssrExternal` server-side but still
  // bundled into the client, and must be pathed via `nextbase` so the optimizer
  // pre-bundles the exact copy the runtime loads.
  '@nextbasecms/ui > @dnd-kit/modifiers',
  '@nextbasecms/ui > dequal/lite',
  'nextbase > zod',
  // The storage client-upload suites (esp. vercel-blob) crawl part of the
  // `nextbase` server runtime into the client bundle and discover these late,
  // triggering several "optimized dependencies changed. reloading" waves that
  // reload the page mid-test (the bulk-upload drawer's Create New button /
  // dropzone vanish and the direct-to-bucket PUT never fires). Pre-bundle the
  // whole observed set so the first pass is complete.
  'nextbase > undici',
  'nextbase > jose',
  'nextbase > dataloader',
  'nextbase > path-to-regexp',
  'nextbase > console-table-printer',
  'nextbase > ci-info',
  'nextbase > image-dimensions',
  'nextbase > ipaddr.js',
  'nextbase > range-parser',
  'nextbase > sanitize-filename',
  // `@azure/storage-blob` is excluded, so pre-bundle its CommonJS browser dependency explicitly.
  '@azure/storage-blob > events',
]

/**
 * `nextbase` entry points the `rsc` Worker environment pre-bundles up front. The
 * Nextbase packages it leaves unbundled (`@nextbasecms/ui`, `richtext-lexical`,
 * `tanstack-start`) import them, but the dependency scan doesn't look inside
 * those packages, so each one would be discovered on the first admin request and
 * re-optimize and reload the Worker.
 */
export const workerdRscOptimizeDepsInclude = ['nextbase/auth', 'nextbase/internal', 'nextbase/shared']
