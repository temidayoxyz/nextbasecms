import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const ledgerPath = 'docs/project/TRANSFORMATION-LEDGER.md'
const references = ['docs/design.md', 'docs/architecture.md', ledgerPath]
const instructions = readFileSync('AGENTS.md', 'utf8')
const ledger = readFileSync(ledgerPath, 'utf8')
const ids = new Set()
const latestByPhase = new Map()

for (const path of references) {
  if (!instructions.includes(`](${path})`)) throw Error(`Missing AGENTS.md link to ${path}`)
  const source = readFileSync(path, 'utf8')
  if (!source.trim()) throw Error(`Empty reference: ${path}`)
  for (const [, target] of source.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^[a-z]+:/i.test(target)) continue
    const [file] = target.split('#')
    if (file && !existsSync(resolve(dirname(path), file))) {
      throw Error(`Broken link in ${path}: ${target}`)
    }
  }
}

for (const section of ledger.split(/^## /m)) {
  const id = section.match(/^(NB-\d{4,})[ \t]*\r?\n/)?.[1]
  if (!id) continue
  if (ids.has(id)) throw Error(`Duplicate ledger entry: ${id}`)
  ids.add(id)
  const phase = section.match(/^\d{4}-\d{2}-\d{2} · Phase (\d+) · /m)?.[1]
  if (phase === undefined || Number(phase) > 12) throw Error(`Missing or invalid phase for ${id}`)
  latestByPhase.set(Number(phase), id)
}
if (!ids.size) throw Error('Missing ledger entries')
for (let phase = 0; phase <= 12; phase++) {
  const rows = ledger.split('\n').filter((line) => line.startsWith(`| ${phase} |`))
  if (rows.length !== 1) throw Error(`Expected one index row for phase ${phase}`)
  const latest = rows[0].split('|')[3].trim()
  if (latest === '—' && !latestByPhase.has(phase)) continue
  const id = latest.match(/^\[(NB-\d+)\]/)?.[1]
  if (
    !ids.has(id) ||
    latestByPhase.get(phase) !== id ||
    !latest.startsWith(`[${id}](#${id.toLowerCase()})`)
  ) {
    throw Error(`Invalid ledger link for phase ${phase}`)
  }
}

// Squash commits may carry multiple trailers. Shallow clones only see local history.
const log = execFileSync('git', ['log', '--format=%H %s%n%b', '--grep=^Ledger: NB-'], {
  encoding: 'utf8',
})
const recorded = new Set()
for (const [, id] of log.matchAll(/^Ledger: (NB-\d+)\b/gm)) {
  recorded.add(id)
  if (!ids.has(id)) throw Error(`Commit refers to missing entry: ${id}`)
}
const audit = process.argv.includes('--audit')
if (audit || process.argv.includes('--history')) {
  const missing = [...ids].filter((id) => !recorded.has(id))
  if (missing.length) throw Error(`No local commit trailer for ${missing.join(', ')}`)
  console.log(`Matched all ${ids.size} entries to local Git history.`)
}
console.log(`Checked ${references.length} references, 13 phases and ${ids.size} ledger entries.`)

if (audit) {
  // Audit the transformation branch itself, excluding merge commits and inherited history.
  const base = 'e2ef403795f40adaa150f53263b49c0adc86c5cf'
  execFileSync('git', ['merge-base', '--is-ancestor', base, 'HEAD'])
  const commits = execFileSync(
    'git',
    ['log', '--no-merges', '--first-parent', '--format=%H%n%b%x00', base + '..HEAD'],
    { encoding: 'utf8' },
  )
    .split('\0')
    .map((entry) => entry.trim())
    .filter(Boolean)
  const owners = new Map()
  for (const entry of commits) {
    const [sha] = entry.split('\n')
    const trailers = [...entry.matchAll(/^Ledger: (NB-\d+)\s*$/gm)]
    if (!trailers.length) throw Error('Unrecorded commit ' + sha)
    for (const [, id] of trailers) {
      if (owners.has(id)) throw Error(id + ' repeated in ' + owners.get(id) + ' and ' + sha)
      owners.set(id, sha)
    }
  }
  console.log(
    `Audited ${commits.length} non-merge first-parent commits and ${owners.size} unique trailers.`,
  )
}
