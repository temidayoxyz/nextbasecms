import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)

/**
 * SCSS `@import`/`@use` importers applied for every Nextbase consumer.
 *
 * Resolves webpack-style `~@nextbasecms/...` tilde specifiers (emitted by
 * first-party Nextbase package styles, e.g. `@nextbasecms/richtext-slate`) to the
 * installed package via Node resolution. Because it goes through the package's
 * `exports` map, it picks the workspace `src` scss in the monorepo and the
 * published `dist` scss in a consumer install automatically — no per-app
 * `findFileUrl` shim needed.
 */
export const nextbaseScssImporters = [
  {
    findFileUrl(url: string): null | URL {
      if (!url.startsWith('~@nextbasecms/')) {
        return null
      }
      try {
        return pathToFileURL(require.resolve(url.slice(1)))
      } catch {
        return null
      }
    },
  },
]
