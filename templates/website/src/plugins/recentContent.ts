import type { CollectionSlug, WidgetInstance } from 'payload'

import { definePlugin } from 'payload'

type Options = {
  collections: CollectionSlug[]
  limit?: number
}

/** Add recent records to an explicit starter layout without changing saved dashboards. */
export const recentContent = definePlugin<Options>({
  slug: 'nextbase-recent-content',
  plugin: ({ config, options }) => {
    const dashboard = config.admin?.dashboard
    const layout = dashboard?.defaultLayout
    if (!dashboard || !Array.isArray(layout)) {
      return config
    }

    const widgets: WidgetInstance[] = []
    for (const slug of new Set(options.collections)) {
      if (!config.collections?.some((collection) => collection.slug === slug)) {
        continue
      }
      if (
        layout.some(
          (item) => item.widgetSlug === 'collection-query' && item.data?.relatedCollection === slug,
        )
      ) {
        continue
      }
      widgets.push({
        data: {
          limit: options.limit ?? 5,
          relatedCollection: slug,
          sortDirection: 'desc',
          sortField: 'updatedAt',
        },
        widgetSlug: 'collection-query',
        width: 'medium',
      })
    }

    return {
      ...config,
      admin: {
        ...config.admin,
        dashboard: { ...dashboard, defaultLayout: [...layout, ...widgets] },
      },
    }
  },
})
