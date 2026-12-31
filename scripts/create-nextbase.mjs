import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFile, lstat, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const template = join(root, 'templates', 'website')
const [name, option, ...extra] = process.argv.slice(2)
const usage = 'Usage: pnpm run create:nextbase <site-name> [--db=sqlite|postgres|mongodb]'
const databases = {
  mongodb: 'mongodb://127.0.0.1/nextbase-' + name,
  postgres: 'postgresql://127.0.0.1:5432/nextbase_' + name?.replaceAll('-', '_'),
  sqlite: 'file:./nextbase.db',
}
const database = option === undefined ? 'postgres' : option.slice('--db='.length)

async function createSite() {
  if (name === '--help' || name === '-h') {
    console.log('Nextbase CMS • Create a website in sites/<site-name>\n' + usage)
    return
  }
  if (
    (option !== undefined && !option.startsWith('--db=')) ||
    !Object.hasOwn(databases, database)
  ) {
    throw Error(usage)
  }
  if (
    !name ||
    extra.length ||
    !/^[a-z][a-z0-9-]{0,47}$/.test(name) ||
    /^(aux|con|prn|nul|com\d|lpt\d)$/.test(name)
  ) {
    throw Error(usage + '\nUse 1–48 lowercase letters, numbers or hyphens starting with a letter.')
  }

  const files = execFileSync('git', ['ls-files', '-z', '--', '.'], {
    cwd: template,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
  if (!files.includes('package.json') || !files.includes('src/nextbase.config.ts')) {
    throw Error('Run from a Nextbase CMS source checkout with the website starter.')
  }

  const sites = join(root, 'sites')
  await mkdir(sites, { recursive: true })
  if (!(await lstat(sites)).isDirectory()) throw Error('sites must be a local directory')
  const target = join(sites, name)
  await mkdir(target)
  for (const file of files) {
    if (file.split('/').some((part) => part.startsWith('.env') && part !== '.env.example')) continue
    const source = join(template, file)
    if (!(await lstat(source)).isFile()) throw Error('Unsupported starter entry: ' + file)
    const destination = join(target, file)
    await mkdir(dirname(destination), { recursive: true })
    await copyFile(source, destination)
  }

  const manifest = join(target, 'package.json')
  const pkg = JSON.parse(await readFile(manifest, 'utf8'))
  pkg.name = '@sites/' + name
  pkg.private = true
  pkg.description = 'Nextbase CMS website'
  if (database !== 'mongodb') {
    const { tsImport } = await import('tsx/esm/api')
    const { configureNextbaseConfig } = await tsImport(
      '../packages/create-nextbase-app/src/lib/ast/nextbase-config.ts',
      import.meta.url,
    )
    const result = await configureNextbaseConfig(join(target, 'src/nextbase.config.ts'), {
      db: { type: database, envVarName: 'DATABASE_URL' },
      formatWithOxfmt: true,
    })
    if (!result.success) throw Error(result.error?.userMessage || 'Database configuration failed')
    delete pkg.dependencies['@nextbasecms/db-mongodb']
    pkg.dependencies['@nextbasecms/db-' + database] = 'workspace:*'
    const example = join(target, '.env.example')
    const contents = await readFile(example, 'utf8')
    await writeFile(
      example,
      contents
        .replace(/^# This starter uses.*\r?\n/, '')
        .replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=' + databases[database]),
    )
  }
  await writeFile(manifest, JSON.stringify(pkg, null, 2) + '\n')
  const env = [
    'DATABASE_URL=' + databases[database],
    'NEXT_PUBLIC_SERVER_URL=http://localhost:3000',
    'NEXTBASE_SITE_THEME=studio',
    'NEXTBASE_CACHE_NAMESPACE=' + name,
    ...['NEXTBASE_SECRET', 'CRON_SECRET', 'PREVIEW_SECRET'].map(
      (key) => key + '=' + randomBytes(32).toString('hex'),
    ),
  ]
  await writeFile(join(target, '.env'), env.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
  console.log(
    'Created sites/' +
      name +
      '. Review its .env and database settings.\n' +
      'pnpm install\npnpm --filter ' +
      pkg.name +
      ' exec nextbase generate:types\npnpm --filter ' +
      pkg.name +
      ' dev',
  )
}

createSite().catch((error) => {
  console.error(
    'Nextbase CMS:',
    error.code === 'EEXIST' ? 'Destination already exists.' : error.message,
  )
  process.exitCode = 1
})
