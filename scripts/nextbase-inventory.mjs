import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 << 20 })
const files = git('ls-files', '-z').split('\0').filter(Boolean)
const manifests = files.filter((file) =>
  /^(?:(?:packages|tools)\/[^/]+|test|templates\/(?:blank|blank-tanstack|website|ecommerce))\/package.json$/.test(file),
)
const packages = manifests.map((file) => ({
  file,
  ...JSON.parse(readFileSync(file, 'utf8')),
}))
const names = new Set(packages.map(({ name }) => name))
const external = new Set()
const edges = new Map()
for (const pkg of packages) {
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies })
  edges.set(pkg.name, deps.filter((name) => names.has(name)).sort())
  for (const name of deps) {
    if (!names.has(name)) external.add(name)
  }
}

const visited = new Set()
const stack = []
function visit({ name }) {
  if (stack.includes(name)) {
    console.log('Runtime cycle:', [...stack.slice(stack.indexOf(name)), name].join(' → '))
    return
  }
  if (visited.has(name)) return
  visited.add(name)
  stack.push(name)
  for (const child of edges.get(name)) visit({ name: child })
  stack.pop()
}

console.log('Tracked files:', files.length)
console.log('Workspace members:', packages.length)
console.log('Distinct direct external runtime dependencies:', external.size)
for (const pkg of packages) {
  visit(pkg)
  console.log(pkg.file, pkg.name, '→', edges.get(pkg.name).join(', ') || '—')
}
const hits = git('grep', '-Iliz', 'nextbase', '--', '.').split('\0').filter(Boolean)
const groups = new Map()
for (const file of hits) {
  const group = file.includes('/') ? file.split('/')[0] : '(root)'
  groups.set(group, (groups.get(group) ?? 0) + 1)
}
console.log('Tracked text files mentioning Nextbase (case insensitive):', hits.length)
console.table(Object.fromEntries(groups))
