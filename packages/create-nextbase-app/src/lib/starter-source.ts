import { readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export function sourceRepository() {
  const repository = process.env.NEXTBASE_STARTER_REPOSITORY
  if (repository && !/^[\w-]+\/[\w.-]+$/.test(repository)) {
    throw new Error('Expected NEXTBASE_STARTER_REPOSITORY to be a GitHub owner/repository')
  }
  return repository
}

export async function localExamples() {
  const directory = fileURLToPath(new URL('../../../../examples/', import.meta.url))
  const entries = await readdir(directory, { withFileTypes: true })
  return entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
}

export function sourceArchive({ branch }: { branch: string }) {
  const repository = sourceRepository()
  if (!repository) throw new Error('Set NEXTBASE_STARTER_REPOSITORY for remote starter downloads')
  return {
    root: repository.split('/')[1] + '-' + branch.replace(/^v/, '').replaceAll('/', '-'),
    url: `https://codeload.github.com/${repository}/tar.gz/${encodeURIComponent(branch)}`,
  }
}
