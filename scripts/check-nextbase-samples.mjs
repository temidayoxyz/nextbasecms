import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

for (const name of ['website', 'with-vercel-website', 'ecommerce']) {
  const root = join('templates', name, 'src')
  const group = name === 'ecommerce' ? '(app)' : '(frontend)'
  const route = readFileSync(join(root, 'app', group, 'next/seed/route.ts'), 'utf8')
  const setup = join(root, 'endpoints/seed')
  const source = readFileSync(join(setup, 'index.ts'), 'utf8')
  const handler = route.slice(route.indexOf('export async function POST'))
  const guard = handler.split('await getNextbase')[0]
  assert.match(
    guard,
    /NODE_ENV === 'production' \|\| process.env.NEXTBASE_ENABLE_SEED !== 'true'/,
    name,
  )
  assert.match(guard, /status: 404/, name)
  assert.match(handler, /status: 403/, name)
  assert.match(handler, /status: 409/, name)
  assert.doesNotMatch(
    source,
    /overrideAccess:\s*true|\.delete(?:Many|Versions)?\(|password:\s*['"`]|\bfetch\(/,
    name,
  )
  const preflight = source.split('nextbase.create(')[0]
  assert.match(preflight, /overrideAccess: false/, name)
  assert.match(preflight, /nextbase\.count\(/, name)
  assert.match(preflight, /nextbase\.findGlobal\(/, name)
  const images = [...source.matchAll(/filePath: imagePath\('([^']+)'\)/g)]
  assert.ok(images.length, name)
  for (const [, file] of images) assert.ok(readFileSync(join(setup, file)).length, file)
  console.log(name, images.length, 'local samples and setup guards checked')
}
