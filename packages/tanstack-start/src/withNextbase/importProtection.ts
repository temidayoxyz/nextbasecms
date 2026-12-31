import { builtinModules } from 'node:module'

/**
 * Specifiers that must never appear in the client module graph. These are the
 * server-only Nextbase entry points plus Node.js built-ins and a handful of
 * Node-only npm packages that Nextbase pulls in transitively.
 */
export const serverOnlyClientSpecifiers: Array<RegExp | string> = [
  /^node:/,
  new RegExp(`^(${builtinModules.join('|')})(\\/|$)`),
  '@nextbase-config',
  /^@nextbasecms\/next\/rsc/,
  /^@nextbasecms\/richtext-lexical\/rsc/,
  /^@nextbasecms\/richtext-slate\/rsc/,
  '@nextbasecms/ui/server',
  /^@nextbasecms\/tanstack-start\/(layouts|routes|rsc|server)/,
  'sharp',
  'busboy',
  'croner',
  'pino',
  'pino-pretty',
  'prompts',
  'ws',
  'undici',
  'get-tsconfig',
  /^file-type/,
  /^react-dom\/server/,
]

/**
 * Allowlist callback for the `tanstackStart` plugin's import-protection. These
 * are the legitimate cross-environment imports in our monorepo that we want
 * to permit even when they appear to cross a server/client boundary.
 */
export function onImportProtectionViolation(violation: unknown): boolean | void {
  const info = violation as {
    envType: 'client' | 'server'
    importer: string
    resolved?: string
  }

  const allowedClientFileImporters = /\/richtext-lexical\/.*\/exports\/client\/|\/ui\//

  if (
    info.envType === 'server' &&
    info.resolved?.includes('.client.') &&
    allowedClientFileImporters.test(info.importer)
  ) {
    return false
  }

  if (info.importer.includes('/richtext-lexical/') && info.importer.includes('/field/Diff/')) {
    return false
  }

  if (info.importer.includes('/packages/nextbase/') || info.importer.includes('/nextbase/dist/')) {
    return false
  }

  if (
    info.importer.includes('@nextbasecms/ui') &&
    (info.importer.includes('/exports/rsc/') || info.importer.includes('/rsc/index'))
  ) {
    return false
  }

  if (info.envType === 'server' && info.importer.includes('vite-rsc/client-references')) {
    return false
  }
}

export const defaultImportProtectionIgnoreImporters: RegExp[] = [/^src\/importMap\.js(?:\?.*)?$/]
