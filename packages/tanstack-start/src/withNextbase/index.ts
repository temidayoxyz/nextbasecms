import type { ConfigEnv, Logger, PluginOption, UserConfig, UserConfigFnObject } from 'vite'

// Optional peers, not deps: `plugin-rsc` is a singleton, so bundling our own copy
// alongside the host's would load two instances and crash.
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import rsc from '@vitejs/plugin-rsc'
import path from 'node:path'
import { createLogger, mergeConfig } from 'vite'

import {
  buildExternalPackages,
  devExternalPackages,
  nextbaseNoExternalPatterns,
  ssrExternalPackages,
} from './config/external.js'
import { optimizeDepsExcludeDefaults, optimizeDepsIncludeDefaults } from './config/optimizeDeps.js'
import { nextbaseScssImporters } from './config/scss.js'
import { nextbaseDevConfigReload } from './devConfigReload.js'
import {
  defaultImportProtectionIgnoreImporters,
  onImportProtectionViolation,
  serverOnlyClientSpecifiers,
} from './importProtection.js'
import { nextbaseNodeDevTasks } from './nodeDevTasks/index.js'
import { nextbaseServerEnvironments } from './serverEnvironments.js'
import { clientModuleResolution } from './workarounds/clientModuleResolution.js'
import { nextbaseDevTransforms } from './workarounds/devTransforms.js'
import { reactDomServerInRsc } from './workarounds/reactDomServerInRsc.js'
import { ssrStripDistStyleImports } from './workarounds/stripDistStyleImports.js'
import { stubPrettierInClient } from './workarounds/stubPrettierInClient.js'
import { wrapCjsForClient } from './workarounds/wrapCjsForClient.js'

/**
 * Vite dependency warnings Nextbase consumers can't act on: third-party packages
 * ship sourcemaps whose original sources aren't published, so Vite warns on
 * every one. Suppressed by default (see `silenceDependencyWarnings`).
 *
 * `Failed to load source map` covers deps that ship a `sourceMappingURL` comment
 * without the `.map` file it points at (e.g. `undici`'s `lib/llhttp/*.js`, pulled
 * in via `@vercel/blob`). Vite appends the underlying `ENOENT` stack to that one,
 * so each occurrence is a ~10-line block that buries real log output.
 */
const suppressibleWarningPatterns = [
  'points to missing source files',
  'Sourcemap for',
  'Failed to load source map',
  'references a map file outside its package',
]

/**
 * Wraps a Vite logger so warnings matching {@link suppressibleWarningPatterns}
 * are dropped. Mutates and returns the given logger (or a fresh default one).
 */
function withQuietedDependencyWarnings(existing?: Logger): Logger {
  const logger = existing ?? createLogger()
  const shouldSuppress = (msg: unknown): boolean =>
    typeof msg === 'string' && suppressibleWarningPatterns.some((pattern) => msg.includes(pattern))

  const baseWarn = logger.warn.bind(logger)
  const baseWarnOnce = logger.warnOnce.bind(logger)
  logger.warn = (msg, options) => {
    if (!shouldSuppress(msg)) {
      baseWarn(msg, options)
    }
  }
  logger.warnOnce = (msg, options) => {
    if (!shouldSuppress(msg)) {
      baseWarnOnce(msg, options)
    }
  }
  return logger
}

/** Applies dependency-warning suppression to a config in place when enabled. */
function applyDependencyWarningSuppression(config: UserConfig, enabled: boolean): UserConfig {
  if (enabled) {
    config.customLogger = withQuietedDependencyWarnings(config.customLogger)
  }
  return config
}

export type WithNextbaseOptions = {
  /** Extra import-protection `ignoreImporters` patterns for the TanStack Start plugin. */
  additionalIgnoreImporters?: RegExp[]
  /** Extra globs exempted from the `.client.*` SSR denial (beyond the default node_modules exemption). */
  clientDenialExcludeFiles?: string[]
  /** Transform server packages in development. Enable when linking Nextbase source. Defaults to `false`. */
  devBundleServerPackages?: boolean
  /**
   * Packages externalized on dev serve only (the build bundles them).
   * List CommonJS deps that 500 with `__cjs_module_runner_transform` — the RSC
   * plugin's CJS-to-ESM rewrite breaks on their circular `require`s. Ignored in
   * environments that run in workerd, which bundle everything.
   */
  devServerExternalPackages?: string[]
  /** Path to the user's `nextbase.config.ts` (required) */
  nextbaseConfigPath: string
  /** TanStack router routes directory relative to `srcDirectory`. Defaults to `'app'` */
  routesDirectory?: string
  /** Silence Vite warnings about third-party dependency sourcemaps. Defaults to `true`. */
  silenceDependencyWarnings?: boolean
  /** TanStack source directory. Defaults to `'src'` */
  srcDirectory?: string
  /** Extra Vite config deep-merged over the Nextbase defaults. Ignored in `build` mode. */
  vite?: UserConfig
}

/** The `nitro()` options Nextbase's server build requires. Typed structurally — `nitro` is the host's dependency, not Nextbase's. */
export type NextbaseNitroOptions = {
  traceDeps: string[]
}

/** The options Nextbase's admin requires for each third-party plugin. */
export type NextbasePluginOptions = {
  nitro: NextbaseNitroOptions
  react: NonNullable<Parameters<typeof viteReact>[0]>
  rsc: NonNullable<Parameters<typeof rsc>[0]>
  tanstackStart: NonNullable<Parameters<typeof tanstackStart>[0]>
}

export type WithNextbaseBuilderContext = {
  env: ConfigEnv
  /** Options to pass to the `viteReact`/`rsc`/`tanstackStart` factories you import. */
  pluginOptions: NextbasePluginOptions
}

/**
 * Returns the extra Vite config — the plugins you instantiate plus any overrides.
 * `withNextbase` deep-merges it onto Nextbase's base config, so you don't spread or
 * merge the base yourself.
 */
export type WithNextbaseBuilder = (context: WithNextbaseBuilderContext) => UserConfig

/**
 * Vite config helper for Nextbase + TanStack Start; the counterpart to Next.js'
 * `withNextbase`.
 *
 * Zero-config — Nextbase instantiates the RSC, React, and TanStack Start plugins:
 *
 * ```ts
 * export default withNextbase(undefined, { nextbaseConfigPath: './src/nextbase.config.ts' })
 * ```
 *
 * Guest mode — pass a `build` callback to instantiate them yourself (one copy of
 * each; `@vitejs/plugin-rsc` is a hard singleton). Return only your additions;
 * `withNextbase` deep-merges them onto Nextbase's base config:
 *
 * ```ts
 * export default withNextbase(
 *   ({ pluginOptions }) => ({
 *     plugins: [
 *       rsc(pluginOptions.rsc),
 *       tanstackStart(pluginOptions.tanstackStart),
 *       viteReact(pluginOptions.react),
 *       nitro(pluginOptions.nitro), // only if the app deploys through Nitro
 *     ],
 *     // ...other config options
 *   }),
 *   { nextbaseConfigPath: './src/nextbase.config.ts' },
 * )
 * ```
 */
export function withNextbase(
  build: undefined | WithNextbaseBuilder,
  options: WithNextbaseOptions,
): UserConfigFnObject {
  const {
    additionalIgnoreImporters = [],
    clientDenialExcludeFiles = [],
    devBundleServerPackages = false,
    devServerExternalPackages = [],
    nextbaseConfigPath,
    routesDirectory = 'app',
    silenceDependencyWarnings = true,
    srcDirectory = 'src',
    vite,
  } = options

  return (env) => {
    // `pluralize` ships a UMD wrapper that throws when run through Vite's dev SSR
    // transform, so dev serve keeps it external and lets Node require it.
    // The production build must bundle it instead: it is reached from the
    // force-bundled `@nextbasecms/ui` / `@nextbasecms/translations`, and Vite would
    // otherwise externalize it into a client chunk as a bare specifier that pnpm
    // can't resolve from `dist/` at runtime. Dropping it from the externals list
    // isn't enough — Vite externalizes deps of `noExternal` packages by default,
    // so it must be forced back in via `noExternal`.
    const isBuild = env.command === 'build'
    const noExternalPatterns = isBuild
      ? [...nextbaseNoExternalPatterns, 'pluralize']
      : nextbaseNoExternalPatterns
    // Dev serve externalizes the server-only Node packages (including `pluralize`,
    // whose UMD wrapper breaks under Vite's SSR transform). The prod build instead
    // externalizes the package boundaries (`buildExternalPackages`) and drops
    // `pluralize` so it bundles — leaving it in `ssr.external` would win over
    // `noExternal` and re-emit the bare specifier.
    // Dev serve also honors `devServerExternalPackages`, the app's own CJS
    // dependencies that break under the RSC plugin's CJS-to-ESM rewrite; the build
    // needs none of it, since Rollup bundles CJS correctly.
    // Environments that run in workerd get neither list (see `nextbaseServerEnvironments`).
    const devExternal = [
      ...new Set([
        ...(devBundleServerPackages ? [] : devExternalPackages),
        ...devServerExternalPackages,
        ...ssrExternalPackages,
      ]),
    ]

    const nodeDevTasks = nextbaseNodeDevTasks({ nextbaseConfigPath })

    const base: UserConfig = {
      build: {
        cssMinify: 'esbuild',
      },
      css: {
        preprocessorOptions: {
          scss: {
            importers: nextbaseScssImporters,
            silenceDeprecations: ['import', 'global-builtin'],
          },
        },
      },
      define: {
        global: 'globalThis',
      },
      optimizeDeps: {
        exclude: optimizeDepsExcludeDefaults,
        include: optimizeDepsIncludeDefaults,
      },
      // Nextbase's internal workaround plugins only. The RSC, TanStack Start, and
      // React plugins are appended below (default form) or by the consumer's
      // `build` callback (guest form).
      plugins: [
        nextbaseServerEnvironments({
          buildExternal: buildExternalPackages,
          devExternal,
          isBuild,
          noExternal: noExternalPatterns,
        }),
        clientModuleResolution(),
        wrapCjsForClient(),
        ssrStripDistStyleImports(),
        reactDomServerInRsc(),
        stubPrettierInClient(),
        nextbaseDevTransforms(),
        nodeDevTasks.plugin,
        nextbaseDevConfigReload({ beforeReload: nodeDevTasks.rerun, nextbaseConfigPath }),
      ],
      resolve: {
        alias: [{ find: '@nextbase-config', replacement: path.resolve(nextbaseConfigPath) }],
        dedupe: [
          'react',
          'react-dom',
          'scheduler',
          '@nextbasecms/ui',
          '@nextbasecms/richtext-lexical',
        ],
        extensions: ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'],
        tsconfigPaths: true,
      },
    }

    const pluginOptions: NextbasePluginOptions = {
      nitro: nextbaseNitroOptions(),
      react: nextbaseReactOptions(),
      rsc: nextbaseRscOptions(),
      tanstackStart: nextbaseTanstackStartOptions({
        additionalIgnoreImporters,
        clientDenialExcludeFiles,
        routesDirectory,
        srcDirectory,
      }),
    }

    if (build) {
      return applyDependencyWarningSuppression(
        mergeConfig(base, build({ env, pluginOptions })),
        silenceDependencyWarnings,
      )
    }

    base.plugins = [
      ...(base.plugins as PluginOption[]),
      rsc(pluginOptions.rsc),
      tanstackStart(pluginOptions.tanstackStart),
      viteReact(pluginOptions.react),
    ]

    const merged = vite ? mergeConfig(base, vite) : base

    return applyDependencyWarningSuppression(merged, silenceDependencyWarnings)
  }
}

/** `@vitejs/plugin-rsc` options for Nextbase: `serverHandler: false` (TanStack owns the handler). */
export function nextbaseRscOptions(): NonNullable<Parameters<typeof rsc>[0]> {
  return { serverHandler: false }
}

/**
 * `nitro/vite` options for Nextbase's server build. `tslib*` full-traces `tslib`
 * so an externalized dep's `tslib/modules/index.js` import (its `import.node`
 * export condition) ships — otherwise the build is green and the server 500s
 * with `ERR_MODULE_NOT_FOUND` on the first request.
 */
export function nextbaseNitroOptions(): NextbaseNitroOptions {
  return { traceDeps: ['tslib*'] }
}

/** Transforms application and workspace source without refreshing installed dependencies. */
export function nextbaseReactOptions(): NonNullable<Parameters<typeof viteReact>[0]> {
  return { exclude: /node_modules/, include: /\.[jt]sx?$/ }
}

export type NextbaseTanstackStartOptionsArgs = {
  /** Additional import-protection `ignoreImporters` patterns. */
  additionalIgnoreImporters?: RegExp[]
  /**
   * Extra globs exempted from TanStack's `.client.*` SSR denial, on top of the
   * default node_modules exemption. Needed only when Nextbase's own `.client.*`
   * files resolve outside node_modules (e.g. the monorepo's `packages` sources).
   */
  clientDenialExcludeFiles?: string[]
  /** TanStack router routes directory relative to `srcDirectory`. Defaults to `'app'`. */
  routesDirectory?: string
  /** TanStack source directory. Defaults to `'src'`. */
  srcDirectory?: string
}

/**
 * The `tanstackStart` options Nextbase's admin requires (import protection and
 * route discovery). TanStack Start is one-per-app, so a host that already runs it
 * should merge these into its single `tanstackStart` call.
 */
export function nextbaseTanstackStartOptions(
  args: NextbaseTanstackStartOptionsArgs = {},
): NonNullable<Parameters<typeof tanstackStart>[0]> {
  const {
    additionalIgnoreImporters = [],
    clientDenialExcludeFiles = [],
    routesDirectory = 'app',
    srcDirectory = 'src',
  } = args

  return {
    importProtection: {
      client: { excludeFiles: [], specifiers: serverOnlyClientSpecifiers },
      exclude: ['**/node_modules/**'],
      ignoreImporters: [...defaultImportProtectionIgnoreImporters, ...additionalIgnoreImporters],
      include: ['**/*'],
      mockAccess: 'warn',
      onViolation: onImportProtectionViolation,
      // Nextbase's `.client.*` components are React Client Components that must be
      // server-rendered during SSR; TanStack's default `**/*.client.*` server
      // denial would mock and crash them. All such files live in `@nextbasecms/*`
      // packages, so keep the denial (host `.client.*` files still get it) and
      // just exempt Nextbase's — `node_modules` covers published installs.
      server: { excludeFiles: ['**/node_modules/**', ...clientDenialExcludeFiles] },
    },
    router: {
      // Ignore generated importMap files and colocated `*.functions.ts` modules
      // (they define `createServerFn`s, not routes).
      routeFileIgnorePattern: 'importMap\\.(?:d\\.ts|js|server\\.ts)$|\\.functions\\.',
      routesDirectory,
    },
    rsc: { enabled: true },
    srcDirectory,
  }
}
