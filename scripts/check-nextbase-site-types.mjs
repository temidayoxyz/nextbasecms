import { existsSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const starter = process.argv[2] ?? 'website'
if (!['website', 'with-vercel-website', 'ecommerce'].includes(starter)) {
  throw new Error('Unsupported site starter')
}
const site = join(root, 'templates', starter)
const base = join(site, 'tsconfig.json')
const source = JSON.parse(readFileSync(base, 'utf8'))
const paths = {}
for (const [key, values] of Object.entries(source.compilerOptions.paths)) {
  paths[key] = values.map((value) => resolve(site, value))
}
// A consuming app sees package declarations. Importing source here would apply the
// website's GeneratedTypes augmentation to the implementation of every dependency.
for (const dir of readdirSync(join(root, 'packages'))) {
  const folder = join(root, 'packages', dir)
  const manifest = join(folder, 'package.json')
  if (!existsSync(manifest)) continue
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  for (const [key, value] of Object.entries(pkg.exports || {})) {
    const target =
      typeof value === 'string' ? value : value?.types || value?.import || value?.default
    if (typeof target !== 'string' || !target.startsWith('./src/') || !/[.][jt]sx?$/.test(target))
      continue
    const output = resolve(
      folder,
      target.replace('./src/', './dist/').replace(/[.][jt]sx?$/, '.d.ts'),
    )
    if (key.includes('*') || existsSync(output)) paths[pkg.name + key.slice(1)] = [output]
  }
}
const scratch = mkdtempSync(join(tmpdir(), 'nextbase-types-'))
try {
  const file = join(scratch, 'tsconfig.json')
  writeFileSync(
    file,
    JSON.stringify({
      extends: base,
      compilerOptions: { paths, tsBuildInfoFile: join(scratch, 'site.tsbuildinfo') },
    }),
  )
  const typescript = join(site, 'node_modules/typescript')
  const { bin } = JSON.parse(readFileSync(join(typescript, 'package.json'), 'utf8'))
  const result = spawnSync(
    process.execPath,
    [resolve(typescript, bin.tsc ?? bin.tsc6), '-p', file, '--noEmit'],
    { cwd: site, stdio: 'inherit' },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
