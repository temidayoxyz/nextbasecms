import { localExamples, sourceRepository } from './starter-source.js'
import type { ProjectExample } from '../types.js'

import { error, info } from '../utils/log.js'

export async function getExamples({ branch }: { branch: string }): Promise<ProjectExample[]> {
  const repository = sourceRepository()
  let examplesResponseList: { name: string }[]
  if (repository) {
    const url = `https://api.github.com/repos/${repository}/contents/examples?ref=${encodeURIComponent(branch)}`
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Failed to list examples (${response.status})`)
    examplesResponseList = await response.json()
  } else {
    examplesResponseList = await localExamples()
  }

  const examples: ProjectExample[] = examplesResponseList.map((example) => ({
    name: example.name,
    url: `examples/${example.name}#${branch}`,
  }))

  return examples
}

export async function parseExample({
  name,
  branch,
}: {
  branch: string
  name: string
}): Promise<false | ProjectExample> {
  const examples = await getExamples({ branch })

  const example = examples.find((e) => e.name === name)

  if (!example) {
    error(`'${name}' is not a valid example name.`)
    info(`Valid examples: ${examples.map((e) => e.name).join(', ')}`)
    return false
  }

  return example
}
