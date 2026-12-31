import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execFileSync('git', ['ls-files', '-z'], {encoding:'utf8',maxBuffer:16000000}).split('\0').filter(Boolean)
const name = readFileSync('LICENSE.md', 'utf8').match(/\d{4} (\w+) CMS, LLC/)?.[1]
if (!name) throw Error('Cannot identify licensed upstream project')
const previous = new RegExp(name, 'i')
const violations = files.filter(file => {
  if (previous.test(file)) return true
  if (/(^|\/)LICENSE(?:\.md)?$/i.test(file) || file === '.claude/skills') return false
  const bytes = readFileSync(file)
  return !bytes.includes(0) && previous.test(bytes.toString())
})
if (violations.length) throw Error(violations.join('\n'))
console.log('Checked', files.length, 'tracked paths and text files')
