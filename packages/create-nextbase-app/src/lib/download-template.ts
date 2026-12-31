import type { ProjectTemplate } from '../types.js'

import { debug as debugLog } from '../utils/log.js'
import { extractProject } from './extract-project.js'

export async function downloadTemplate({
  debug,
  projectDir,
  template,
}: {
  debug?: boolean
  projectDir: string
  template: ProjectTemplate
}) {
  const branchOrTag = template.url.split('#')?.[1] || 'latest'
  const url = `https://codeload.github.com/nextbasecms/nextbase/tar.gz/${branchOrTag}`
  const filter = `nextbase-${branchOrTag.replace(/^v/, '').replaceAll('/', '-')}/templates/${template.name}/`

  if (debug) {
    debugLog(`Using template url: ${template.url}`)
    debugLog(`Codeload url: ${url}`)
    debugLog(`Filter: ${filter}`)
  }

  await extractProject({ prefix: filter, projectDir, url })
}
