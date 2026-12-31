import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execFileSync(
  'git',
  [
    'ls-files',
    '-z',
    '--',
    'templates/*/src/*.tsx',
    'packages/ui/src/*.tsx',
    'packages/next/src/*.tsx',
    'packages/translations/src/languages/*.ts',
    'templates/*/package.json',
    'packages/*/package.json',
    'test/credentials.ts',
    'test/buildConfigWithDefaults.ts',
  ],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean)

const violations = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  if (file.endsWith('/package.json')) {
    if (file.split('/').length === 3 && /\bpayload\b/i.test(JSON.parse(text).description || ''))
      violations.push(file)
    continue
  }
  for (const [index, line] of text.split('\n').entries()) {
    if (/^\s*(?:\/\/|\*)/.test(line)) continue
    if (
      /payloadSettings:.*(?:Payload|পেলোড)|(?:dev|user)@payloadcms\.com|Welcome to Payload|Payload (?:CMS|Admin Panel|Settings|Logo|Website Template|Ecommerce Template|Blank Template|TanStack Blank Template)\b|raw\.githubusercontent\.com\/payloadcms\/.*\.svg/i.test(
        line,
      )
    ) {
      violations.push(file + ':' + (index + 1))
    }
  }
}
if (!files.length || violations.length)
  throw Error('Check visible branding in ' + violations.join(', '))
console.log('Checked ' + files.length + ' source files and manifests for inherited branding')
