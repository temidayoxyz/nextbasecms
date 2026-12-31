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
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXTBASE_TELEMETRY_DISABLED: '1' },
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
  const fixture = process.env.NEXTBASE_VERIFY_PUBLICATION === '1'
  let publicTotal
  const seed = await fetch('http://127.0.0.1:3182/next/seed', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  assert.equal(seed.status, 404, 'Sample initialization must be unavailable in production')
  console.log('Production sample initialization disabled')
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
  if (fixture) checks.push(['/verify-published', 200, 'text/html'], ['/verify-draft', 404])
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
      const { docs, totalDocs } = JSON.parse(body)
      assert.ok(Number.isInteger(totalDocs))
      publicTotal = totalDocs
      assert.ok(Array.isArray(docs) && docs.every((doc) => doc._status === 'published'))
    }
    if (fixture && path === '/pages-sitemap.xml') {
      assert.match(body, /\/verify-published<\/loc>/)
      assert.doesNotMatch(body, /verify-draft/)
    }
    if (path === '/verify-published') {
      assert.match(body, /<link rel="canonical" href="https?:\/\/[^"]+\/verify-published"/)
      assert.match(body, /<meta property="og:url" content="https?:\/\/[^"]+\/verify-published"/)
    }
    if (type === 'xml') assert.match(body, /<(sitemapindex|urlset)\b/)
    console.log(path, res.status)
  }
  const graph = async ({ query }) => {
    const response = await fetch('http://127.0.0.1:3182/api/graphql', {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(30000),
    })
    assert.equal(response.status, 200)
    return response.json()
  }
  const pages = await graph({
    query: 'query { Pages(limit: 5) { totalDocs docs { id _status } } }',
  })
  assert.equal(pages.errors, undefined)
  assert.equal(pages.data.Pages.totalDocs, publicTotal)
  assert.ok(pages.data.Pages.docs.every((doc) => doc._status === 'published'))
  if (fixture) assert.equal(publicTotal, 1)
  if (fixture) {
    const drafts = await graph({
      query: 'query { Pages(draft: true) { totalDocs docs { slug } } }',
    })
    assert.equal(drafts.errors, undefined)
    assert.deepEqual(
      drafts.data.Pages.docs.map((doc) => doc.slug),
      ['verify-published'],
    )
  }
  const users = await graph({ query: 'query { Users(limit: 1) { docs { id } } }' })
  assert.ok(
    users.errors?.some(
      (error) => error.extensions?.status === 403 || /not allowed/i.test(error.message),
    ),
  )
  assert.ok(!users.data?.Users)
  console.log('GraphQL publication and private user checks passed')
} finally {
  server.kill()
}
