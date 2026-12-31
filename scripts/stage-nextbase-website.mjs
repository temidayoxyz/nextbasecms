import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const [db = 'sqlite', mode, ...rest] = process.argv.slice(2)
if (rest.length || (mode && mode !== '--check')) throw Error('Unexpected staging options')
if (!['sqlite', 'postgres', 'mongodb'].includes(db)) throw Error('Unknown database adapter')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const packages = new Map()
for (const dir of readdirSync(join(root, 'packages'))) {
  const folder = join(root, 'packages', dir)
  const manifest = join(folder, 'package.json')
  if (!existsSync(manifest)) continue
  const pkg = read(manifest)
  packages.set(pkg.name, { dir, folder, pkg })
}

// Resolve the starter graph before allocating a checkout. A JavaScript-only
// adapter can silently widen generated ID types when Next checks the site.
const selected = new Set()
const missing = []
function visit(name) {
  if (selected.has(name) || !packages.has(name)) return
  const { folder, pkg } = packages.get(name)
  if (!pkg.publishConfig?.exports) return
  selected.add(name)
  for (const entry of [pkg.publishConfig.main, pkg.publishConfig.types]) {
    if (entry && !existsSync(join(folder, entry))) missing.push(name + ' ' + entry)
  }
  for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies })) visit(dep)
}
const site = read(join(root, 'templates/website/package.json'))
for (const dep of Object.keys(site.dependencies)) {
  visit(dep === '@nextbasecms/db-mongodb' ? '@nextbasecms/db-' + db : dep)
}
if (missing.length) throw Error('Build missing package outputs first\n' + missing.join('\n'))
if (!selected.has('@nextbasecms/db-' + db)) throw Error('Missing adapter package')
if (mode === '--check') {
  console.log('Verified entry points for', selected.size, 'workspace packages')
} else {
  execFileSync(
    'git',
    [
      'diff',
      '--exit-code',
      '--quiet',
      'HEAD',
      '--',
      'packages',
      'templates/website',
      'instrumentation.ts',
    ],
    { cwd: root },
  )
  const target = mkdtempSync(join(tmpdir(), 'nextbase-release-'))
  console.log('Release checkout', target)
  execFileSync('git', ['clone', '--quiet', '--no-hardlinks', root, target])
  for (const name of selected) {
    const { dir, folder, pkg } = packages.get(name)
    const destination = join(target, 'packages', dir)
    const manifest = join(destination, 'package.json')
    const copy = read(manifest)
    for (const key of ['main', 'types', 'imports', 'exports']) {
      if (pkg.publishConfig[key]) copy[key] = pkg.publishConfig[key]
    }
    cpSync(join(folder, 'dist'), join(destination, 'dist'), { recursive: true })
    writeFileSync(manifest, JSON.stringify(copy, null, 2) + '\n')
  }
  console.log('Staged', selected.size, 'packages for', db)
}
