import type { Plugin } from './types.js'

/** Validate the full plan before a plugin can mutate config or perform I/O. */
export function resolvePluginOrder({ plugins }: { plugins: Plugin[] }): Plugin[] {
  const pending = [...plugins].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  if (!pending.some((plugin) => plugin.requires?.length)) {
    return pending
  }

  const counts = new Map<string, number>()
  for (const { slug } of plugins) {
    if (slug) counts.set(slug, (counts.get(slug) ?? 0) + 1)
  }
  for (const { requires, slug } of plugins) {
    for (const name of requires ?? []) {
      if (counts.get(name) !== 1) {
        const reason = counts.has(name) ? 'ambiguous' : 'missing'
        throw new Error(`Plugin "${slug ?? 'anonymous'}" has ${reason} dependency "${name}".`)
      }
    }
  }

  const ordered: Plugin[] = []
  const resolved = new Set<string>()
  while (pending.length) {
    const index = pending.findIndex(
      ({ requires }) => !requires || requires.every((name) => resolved.has(name)),
    )
    if (index === -1) {
      const blocked = pending.map(({ slug }) => slug ?? 'anonymous')
      throw new Error(`Plugin dependency cycle blocks: ${blocked.join(', ')}`)
    }
    const [plugin] = pending.splice(index, 1)
    if (plugin) {
      ordered.push(plugin)
      if (plugin.slug) resolved.add(plugin.slug)
    }
  }
  return ordered
}
