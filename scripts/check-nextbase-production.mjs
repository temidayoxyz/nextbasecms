import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { setTimeout as sleep } from 'node:timers/promises'
import { resolve } from 'node:path'
import { once } from 'node:events'
import assert from 'node:assert/strict'

// Run from a built website. Never send credentials or follow redirects.
const require = createRequire(resolve('package.json'))
const server = spawn(
  process.execPath,
  [require.resolve('next/dist/bin/next'), 'start', '-H', '127.0.0.1', '-p', '3182'],
  {
    stdio: ['ignore', 'pipe', 'inherit'],
    windowsHide: true,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', PAYLOAD_TELEMETRY_DISABLED: '1' },
  },
)
try {
  await Promise.race([
    new Promise((resolve) =>
      server.stdout.on('data', (chunk) => {
        process.stdout.write(chunk)
        if (/Ready in|ready - started/i.test(String(chunk))) resolve()
      }),
    ),
    once(server, 'exit').then(() => {
      throw Error('Preview exited before starting')
    }),
    sleep(30000, undefined, { ref: false }).then(() => {
      throw Error('Preview startup timeout')
    }),
  ])
  const checks = [
    ['/', 200, 'text/html'],
    ['/posts', 200, 'text/html'],
    ['/search', 200, 'text/html'],
    ['/api/users', 403, 'application/json'],
    ['/api/pages', 200, 'application/json'],
    ['/pages-sitemap.xml', 200, 'xml'],
    ['/posts-sitemap.xml', 200, 'xml'],
    ['/sitemap.xml', 200, 'xml'],
    ['/next/preview', 403],
    ['/missing-nextbase-page', 404],
  ]
  for (const [path, status, type] of checks) {
    const res = await fetch(new URL(path, 'http://127.0.0.1:3182'), {
      redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    })
    const body = await res.text()
    assert.equal(res.status, status, path)
    if (type) {
      assert.ok(res.headers.get('content-type')?.includes(type), path)
      assert.ok(body.length > 0, path)
    }
    if (path === '/api/pages') {
      const { docs } = JSON.parse(body)
      assert.ok(Array.isArray(docs) && docs.every((doc) => doc._status === 'published'))
    }
    if (type === 'xml') assert.match(body, /<(sitemapindex|urlset)\b/)
    console.log(path, res.status)
  }
} finally {
  server.kill()
}
