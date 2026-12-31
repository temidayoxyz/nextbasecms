import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execFileSync(
  'git',
  [
    'ls-files',
    '-z',
    '--',
    'templates/*/src/*.tsx',
    'packages/*/src/*.tsx',
    'packages/plugin-mcp/src/mcp/buildMcpServer.ts',
    'packages/create-payload-app/src/main.ts',
    'packages/create-payload-app/src/utils/messages.ts',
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

// Keep original copyright attribution in distributed license files.
const scan = spawnSync('git', ['grep', '-Iliz', '-E', 'payload[[:space:]]+cms\\b', '--', '.'], {
  encoding: 'utf8',
})
if (scan.error) throw scan.error
if (scan.status !== 0 && scan.status !== 1) throw Error(scan.stderr || 'Brand scan failed')
const violations = scan.stdout
  .split('\0')
  .filter((file) => file && !/(^|\/)LICENSE(?:\.md)?$/i.test(file))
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
      file.startsWith('templates/') &&
      file.endsWith('.tsx') &&
      /(?:payloadcms\.com|github\.com\/payloadcms)/i.test(line)
    ) {
      violations.push(file + ':' + (index + 1))
      continue
    }
    if (
      /payloadSettings:.*(?:Payload|পেলোড)|(?:dev|user)@payloadcms\.com|Welcome to Payload|Payload (?:CMS|MCP Server|Admin Panel|Settings|Logo|Website Template|Ecommerce Template|Blank Template|TanStack Blank Template)\b|raw\.githubusercontent\.com\/payloadcms\/.*\.svg/i.test(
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
