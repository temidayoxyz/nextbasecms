import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const options = { encoding: 'utf8', maxBuffer: 16_000_000 }
const files = execFileSync('git', ['ls-files', '-z'], options).split('\0').filter(Boolean)
const copyright = readFileSync('LICENSE.md', 'utf8').match(/^Copyright .*? (\w+) CMS, LLC .*$/m)
if (!copyright) throw Error('Cannot identify licensed upstream project')
const name = copyright[1]
const notices = new Set([
  copyright[0],
  `Modifications made by ${name} CMS, LLC <info@${name.toLowerCase()}cms.com>, 2026`,
  `Copyright (c) 2024 ${name} <info@${name.toLowerCase()}cms.com>. All modification and additions are copyright of ${name}.`,
])
const matches = (text) => text.toLowerCase().includes(name.toLowerCase())
const violations = new Set(files.filter(matches))
const scan = spawnSync('git', ['grep', '-ailzF', '-e', name, '--', '.'], options)
if (scan.error) throw scan.error
if (![0, 1].includes(scan.status)) throw Error(scan.stderr || 'Brand scan failed')
for (const file of scan.stdout.split('\0').filter(Boolean)) {
  if (/(^|\/)LICENSE(?:\.md)?$/i.test(file)) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/).filter(matches)
    if (lines.every((line) => notices.has(line))) continue
  }
  violations.add(file)
}
if (violations.size) throw Error([...violations].join('\n'))
console.log('Checked', files.length, 'tracked paths and files, including binary content')
