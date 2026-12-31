import type { WidgetInstance } from 'nextbase'
import type { CollectionQueryWidget } from '@/nextbase-types'

import { definePlugin } from 'nextbase'

type Options = {
  collections: NonNullable<CollectionQueryWidget['data']>['relatedCollection'][]
  enabled?: boolean
  limit?: number
}

/** Add recent records to an explicit starter layout without changing saved dashboards. */
export const recentContent = definePlugin<Options>({
  slug: 'nextbase-recent-content',
  plugin: ({ config, options }) => {
    if (options.enabled === false) return config

    const dashboard = config.admin?.dashboard
    const layout = dashboard?.defaultLayout
    if (!dashboard || !Array.isArray(layout)) {
      return config
    }

    const widgets: WidgetInstance[] = []
    for (const slug of new Set(options.collections)) {
      const collection = config.collections?.find((item) => item.slug === slug)
      if (!collection || collection.timestamps === false) {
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

    if (!widgets.length) return config

    return {
      ...config,
      admin: {
        ...config.admin,
        dashboard: { ...dashboard, defaultLayout: [...layout, ...widgets] },
      },
    }
  },
})
