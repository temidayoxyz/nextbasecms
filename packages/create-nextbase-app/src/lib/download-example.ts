import { sourceArchive } from './starter-source.js'
import type { ProjectExample } from '../types.js'

import { debug as debugLog } from '../utils/log.js'
import { extractProject } from './extract-project.js'

export async function downloadExample({
  debug,
  example,
  projectDir,
}: {
  debug?: boolean
  example: ProjectExample
  projectDir: string
}) {
  const branchOrTag = example.url.split('#')?.[1] || 'latest'
  const { root, url } = sourceArchive({ branch: branchOrTag })
  const filter = `${root}/examples/${example.name}/`

  if (debug) {
    debugLog(`Using example url: ${example.url}`)
    debugLog(`Codeload url: ${url}`)
    debugLog(`Filter: ${filter}`)
  }

  await extractProject({ prefix: filter, projectDir, url })
}
