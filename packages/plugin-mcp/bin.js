#!/usr/bin/env node
/**
 * stdio MCP server for Nextbase.
 *
 * Loads the project's `nextbase.config.{ts,js}` (via `findConfig`), boots Nextbase,
 * and serves MCP over stdin/stdout. Intended for local-dev MCP clients (Claude
 * Desktop, IDEs) that spawn stdio MCP servers - no running Next.js dev server required.
 *
 * Mirrors `nextbase/bin.js`: by default, transpiles TS on the fly via `tsx`. Pass
 * `--disable-transpile` if your config is already JS (or you've registered your
 * own loader).
 */
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const disableTranspile = process.argv.includes('--disable-transpile')

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const baseURL = pathToFileURL(dirname).toString() + '/'

const start = async () => {
  if (disableTranspile) {
    process.argv = process.argv.filter((arg) => arg !== '--disable-transpile')
    const { runMcpStdio } = await import('./dist/stdio.js')
    await runMcpStdio()
    return
  }

  const { tsImport } = await import('tsx/esm/api')
  const { runMcpStdio } = await tsImport('./dist/stdio.js', baseURL)
  await runMcpStdio()
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[nextbase-mcp] error:', err)
  process.exit(1)
})
