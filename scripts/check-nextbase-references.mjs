import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const ledgerPath = 'docs/project/TRANSFORMATION-LEDGER.md'
const references = ['docs/design.md', 'docs/architecture.md', ledgerPath]
const instructions = readFileSync('AGENTS.md', 'utf8')
const ledger = readFileSync(ledgerPath, 'utf8')
const ids = new Set()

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

for (const [, id] of ledger.matchAll(/^## (NB-\d{4,})\s*$/gm)) {
  if (ids.has(id)) throw Error(`Duplicate ledger entry: ${id}`)
  ids.add(id)
}
if (!ids.size) throw Error('Missing ledger entries')
for (let phase = 0; phase <= 12; phase++) {
  const rows = ledger.split('\n').filter((line) => line.startsWith(`| ${phase} |`))
  if (rows.length !== 1) throw Error(`Expected one index row for phase ${phase}`)
  const latest = rows[0].split('|')[3].trim()
  if (latest === '—') continue
  const id = latest.match(/^\[(NB-\d+)\]/)?.[1]
  if (!ids.has(id) || !latest.startsWith(`[${id}](#${id.toLowerCase()})`)) {
    throw Error(`Invalid ledger link for phase ${phase}`)
  }
}

// Squash commits may carry multiple trailers. Shallow clones only see local history.
const log = execFileSync('git', ['log', '--format=%H %s%n%b', '--grep=^Ledger: NB-'], {
  encoding: 'utf8',
})
for (const [, id] of log.matchAll(/^Ledger: (NB-\d+)\b/gm)) {
  if (!ids.has(id)) throw Error(`Commit refers to missing entry: ${id}`)
}
console.log(`Checked ${references.length} references, 13 phases and ${ids.size} ledger entries.`)
