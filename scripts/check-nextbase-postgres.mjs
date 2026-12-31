import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()
const password = randomUUID()
const id = docker(
  'run',
  '--rm',
  '--detach',
  '--pull=never',
  '--tmpfs',
  '/var/lib/postgresql/data',
  '--publish',
  '127.0.0.1::5432',
  '--env',
  'POSTGRES_DB=nextbase_test',
  '--env',
  'POSTGRES_PASSWORD=' + password,
  'postgres:17-alpine',
)
try {
  const port = docker('port', id, '5432/tcp').split(':').pop()
  for (let attempt = 0; ; attempt++) {
    try {
      docker('exec', id, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres', '-d', 'nextbase_test')
      break
    } catch (error) {
      if (attempt >= 180) {
        console.error(docker('logs', '--tail', '12', id))
        throw error
      }
      await delay(500)
    }
  }
  // Let the database client exit before Docker closes its connections.
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/check-nextbase-website.mjs'], {
    env: {
      ...process.env,
      TSX_TSCONFIG_PATH: 'templates/website/tsconfig.json',
      NEXTBASE_TEST_PG_PORT: port,
      NEXTBASE_TEST_PG_PASSWORD: password,
    },
    stdio: 'inherit',
  })
} finally {
  docker('stop', '--timeout', '2', id)
}
