# Nextbase plugins

The [website starter example](../templates/website/src/plugins/recentContent.ts) adds two latest-record widgets by composing the existing collection query widget. It reads no documents during configuration. The widget uses the signed-in user and access checks when querying. The collection label comes from the active locale.

```ts
import { recentContent } from './recentContent'

const plugins = [recentContent({ collections: ['pages', 'posts'], limit: 5 })]
```

Add the factory result to the starter's plugin list. Choose collections with timestamps. Collections without timestamps, unknown collections, duplicate targets and existing collection widgets are skipped. Dynamic layout callbacks and existing user dashboards remain untouched. Set `enabled: false` to keep the plugin registered without adding widgets. Remove the registration entirely when other plugins no longer depend on its slug. Reset a saved layout separately if needed.

## Contract and trust

- Install reviewed, mutually compatible packages through the application package manager. Use peer dependency ranges for package compatibility. The runtime does not install or sandbox plugins.
- Use a unique slug for discovery and `requires` for mandatory configuration dependencies. See [ordering](adr/0001-configuration.md). The numeric order only ranks ready factories. A plugin must register its hooks before returning its config.
- Extend collections, fields, dashboard widgets, sidebar tabs, custom views or endpoints through the configuration types. Preserve user overrides and avoid global mutable state. Authorize every server operation independently of UI visibility.
- Plugin code has server privileges. Review secret handling, remote calls, data retention and migration effects before enabling it. Document uninstall and rollback steps before adding persisted state. The example changes layout defaults only.
