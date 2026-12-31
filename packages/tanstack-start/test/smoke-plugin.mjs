// Smoke test: verifies `withNextbase` still produces a valid Vite config shape
// and that all Nextbase workaround sub-modules wire up correctly. Run against the
// built output: `node packages/tanstack-start/test/smoke-plugin.mjs`.
//
// The React, RSC, and TanStack Start plugins are now instantiated internally, so
// this test no longer injects mocks for them — it validates the parts of the
// config `withNextbase` owns directly.
import viteReact from '@vitejs/plugin-react'
import rsc from '@vitejs/plugin-rsc'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import {
  nextbaseReactOptions,
  nextbaseRscOptions,
  nextbaseTanstackStartOptions,
  withNextbase,
} from '../dist/withNextbase/index.js'

const factory = withNextbase(undefined, {
  nextbaseConfigPath: '/tmp/fake-nextbase.config.ts',
})

const config = factory({ command: 'serve', mode: 'development' })

const errors = []
const expectKey = (obj, key) => {
  if (!(key in obj)) errors.push(`missing key: ${key}`)
}

expectKey(config, 'css')
expectKey(config, 'define')
expectKey(config, 'environments')
expectKey(config, 'optimizeDeps')
expectKey(config, 'plugins')
expectKey(config, 'resolve')
expectKey(config, 'ssr')

const pluginNames = config.plugins
  .filter(Boolean)
  .flat()
  .map((p) => p?.name)
  .filter(Boolean)

// The Nextbase workaround plugins we own by name — the RSC/TanStack/React plugins
// are third-party and may be returned as arrays, so we don't assert their names.
for (const expected of [
  'nextbase:client-module-resolution',
  'nextbase:wrap-cjs-client',
  'nextbase:ssr-strip-dist-style-imports',
  'nextbase:react-dom-server-in-rsc',
  'nextbase:stub-prettier-in-client',
  'nextbase:dev-transforms',
]) {
  if (!pluginNames.includes(expected)) errors.push(`missing plugin: ${expected}`)
}

// The `~@nextbasecms/...` scss tilde importer must be wired for every consumer.
if (typeof config.css?.preprocessorOptions?.scss?.importers?.[0]?.findFileUrl !== 'function') {
  errors.push('scss tilde importer not wired')
}

// Dependency-warning suppression is on by default, so a customLogger is set.
if (!config.customLogger) {
  errors.push('customLogger not set (silenceDependencyWarnings default)')
}

if (!config.ssr.external.includes('drizzle-kit')) errors.push('ssr.external missing drizzle-kit')
if (!config.ssr.noExternal.some((p) => p === '@nextbasecms/ui'))
  errors.push('ssr.noExternal missing @nextbasecms/ui')

if (!config.optimizeDeps.include.includes('react-dom > scheduler')) {
  errors.push('optimizeDeps.include missing react-dom > scheduler')
}
if (!config.optimizeDeps.exclude.includes('nextbase')) {
  errors.push("optimizeDeps.exclude missing 'nextbase'")
}
if (!config.optimizeDeps.exclude.includes('@nextbasecms/ui')) {
  errors.push("optimizeDeps.exclude missing '@nextbasecms/ui'")
}

// `devServerExternalPackages` joins `ssr.external` on dev serve only — the prod
// build must keep bundling them, since Rollup handles CJS correctly and a bare
// specifier in the output wouldn't resolve.
const cjsFactory = withNextbase(undefined, {
  devServerExternalPackages: ['xml2js'],
  nextbaseConfigPath: '/tmp/fake-nextbase.config.ts',
})

if (!cjsFactory({ command: 'serve', mode: 'development' }).ssr.external.includes('xml2js')) {
  errors.push('devServerExternalPackages missing from ssr.external on serve')
}
if (cjsFactory({ command: 'build', mode: 'production' }).ssr.external.includes('xml2js')) {
  errors.push('devServerExternalPackages must not apply to ssr.external on build')
}

// The `vite` override must be merged on top of the defaults: arrays appended,
// objects deep-merged, and the Nextbase base preserved.
const mergedFactory = withNextbase(undefined, {
  nextbaseConfigPath: '/tmp/fake-nextbase.config.ts',
  vite: {
    optimizeDeps: { include: ['recharts'] },
    server: { port: 4000 },
  },
})
const merged = mergedFactory({ command: 'serve', mode: 'development' })

if (merged.server?.port !== 4000) {
  errors.push('vite override not merged: server.port !== 4000')
}
if (!merged.optimizeDeps.include.includes('recharts')) {
  errors.push('vite override not appended: optimizeDeps.include missing recharts')
}
if (!merged.optimizeDeps.include.includes('react-dom > scheduler')) {
  errors.push('vite override clobbered base: optimizeDeps.include lost defaults')
}

// Nextbase's required plugin options are exposed so the consumer can call the
// plugin factories themselves. They must carry the admin's required settings.
const rscOptions = nextbaseRscOptions()
if (rscOptions.serverHandler !== false) {
  errors.push('nextbaseRscOptions missing serverHandler: false')
}

const tsOptions = nextbaseTanstackStartOptions()
if (tsOptions.rsc?.enabled !== true) {
  errors.push('nextbaseTanstackStartOptions missing rsc.enabled')
}
// The `.client.*` SSR denial stays on (host files keep it); Nextbase's own
// `.client.*` are exempted by excluding `node_modules` rather than disabling it.
if (tsOptions.importProtection?.server?.files !== undefined) {
  errors.push('nextbaseTanstackStartOptions must not override server.files (keep TanStack default)')
}
if (!tsOptions.importProtection?.server?.excludeFiles?.includes('**/node_modules/**')) {
  errors.push('nextbaseTanstackStartOptions must exempt node_modules from the .client.* SSR denial')
}
if (typeof nextbaseReactOptions().include === 'undefined') {
  errors.push('nextbaseReactOptions missing include')
}

// Guest/builder form: the consumer instantiates viteReact/rsc/tanstackStart
// themselves and returns only their additions. `withNextbase` deep-merges those
// onto Nextbase's base config (after warning suppression) and hands the builder
// the plugin options plus env.
let builderContext
const builtConfig = withNextbase(
  (context) => {
    builderContext = context
    return {
      plugins: [
        rsc(context.pluginOptions.rsc),
        tanstackStart(context.pluginOptions.tanstackStart),
        viteReact(context.pluginOptions.react),
      ],
      server: { port: 4000 },
    }
  },
  { nextbaseConfigPath: '/tmp/fake-nextbase.config.ts' },
)({ command: 'serve', mode: 'development' })

if (!builderContext) {
  errors.push('builder callback was not invoked')
}
if (builderContext && !builderContext.env) {
  errors.push('builder context missing env')
}
if (builderContext && !builderContext.pluginOptions?.rsc) {
  errors.push('builder context missing pluginOptions.rsc')
}
// The builder's return value must be merged onto the Nextbase base: its own
// plugins are appended to Nextbase's workaround plugins, and its overrides win.
const builtPluginNames = builtConfig.plugins
  .filter(Boolean)
  .flat()
  .map((p) => p?.name)
  .filter(Boolean)
if (!builtPluginNames.includes('nextbase:client-module-resolution')) {
  errors.push('builder result missing Nextbase workaround plugins (base not merged)')
}
if (builtConfig.server?.port !== 4000) {
  errors.push('builder return value not merged')
}
if (!builtConfig.ssr?.external?.includes('drizzle-kit')) {
  errors.push('builder result missing base ssr.external (base not merged)')
}
if (!builtConfig.customLogger) {
  errors.push('warning suppression not applied to builder result')
}

if (errors.length) {
  console.error('FAIL\n' + errors.map((e) => ' - ' + e).join('\n'))
  process.exit(1)
}
console.log('OK: withNextbase produces expected config shape')
console.log(
  `  ssr.external=${config.ssr.external.length}  ssr.noExternal=${config.ssr.noExternal.length}`,
)
console.log(
  `  optimizeDeps.include=${config.optimizeDeps.include.length}  optimizeDeps.exclude=${config.optimizeDeps.exclude.length}`,
)
