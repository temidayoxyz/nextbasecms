import { x } from 'tar'

export async function extractProject({
  prefix,
  projectDir,
  url,
}: {
  prefix: string
  projectDir: string
  url: string
}) {
  const response = await fetch(url)
  if (!response.ok || !response.body) {
    throw new Error(`Failed to download ${url} (HTTP ${response.status})`)
  }

  let matched = false
  await x({
    cwd: projectDir,
    filter: (entry) => {
      if (!entry.startsWith(prefix) || entry === prefix) return false
      matched = true
      return true
    },
    input: response.body,
    strip: prefix.split('/').length - 1,
  })
  if (!matched) throw new Error(`No project files found under ${prefix}`)
}
