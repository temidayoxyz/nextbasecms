# Develop a Nextbase website

Start with the [workspace quick start](../README.md). The generated site is a private pnpm workspace package. Commands below use the name `press`. Run them from the repository root.

## Follow a request

A site declares its database, collections, globals, plugins and editor in `src/nextbase.config.ts`. The Next.js route handlers in `src/app/(nextbase)` expose the admin and HTTP APIs. The public site lives under `src/app/(frontend)`. Each transport invokes the core operations and their access checks. The site's generated `src/nextbase-types.ts` describes the resulting model.

| Change | Starting point in the website template |
| --- | --- |
| Add a post field, relationship or list column | [Posts](../templates/website/src/collections/Posts/index.ts) |
| Add a reusable layout block | [Block definitions](../templates/website/src/blocks) and [Pages](../templates/website/src/collections/Pages/index.ts) |
| Change upload metadata or derivative sizes | [Media](../templates/website/src/collections/Media.ts) |
| Adjust site navigation | [Header](../templates/website/src/Header/config.ts) and [Footer](../templates/website/src/Footer/config.ts) globals |
| Change publishing rules | [Access policies](../templates/website/src/access) and [hooks](../templates/website/src/hooks) |
| Add an admin extension | [Plugin example](../templates/website/src/plugins/recentContent.ts) and [plugin guide](plugin-architecture.md) |

## Add a first collection

Create `sites/press/src/collections/Resources.ts`. This example gives signed-in editors a private directory of reference links.

```ts
import type { CollectionConfig } from 'nextbase'

import { authenticated } from '../access/authenticated'

export const Resources: CollectionConfig = {
  slug: 'resources',
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'url', 'updatedAt'] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'url', type: 'text', required: true },
  ],
}
```

Import `Resources` in `src/nextbase.config.ts` and add it to the existing `collections` array. If the site uses SQL, review the generated schema migration before applying it to any persistent database. The example stores the URL as text. Validate permitted protocols and destinations before using it as a link or fetching it.

```sh
pnpm --filter @sites/press exec nextbase generate:types
pnpm --filter @sites/press exec nextbase generate:importmap
pnpm --filter @sites/press dev
```

Sign in, open **Resources**, create a record and refresh the list. Check that a signed-out request to `/api/resources` cannot read the entry. The starter treats authenticated users as editors. Introduce explicit roles and field access rules before inviting users with different privileges.

## Read content

For the default starter, `GET /api/posts?limit=5&depth=0` lists published posts for a visitor. Use the [REST](rest-api/overview.mdx) and [GraphQL](graphql/overview.mdx) references for filters and response shapes. Keep request context and user permissions when calling the [Local API](local-api/overview.mdx) from a server function.

```ts
import type { NextbaseRequest } from 'nextbase'

export function listPosts({ req }: { req: NextbaseRequest }) {
  return req.nextbase.find({
    collection: 'posts',
    depth: 0,
    limit: 5,
    overrideAccess: false,
    req,
    sort: '-updatedAt',
    user: req.user,
  })
}
```

Use the request locale when displaying localized fields. Surface validation errors alongside the relevant fields. Treat forbidden access separately from an empty result. Avoid exposing internal errors, credential values or raw request headers to visitors.

## Extend and verify

Review [configuration](configuration/overview.mdx), [fields](fields/overview.mdx), [authentication](authentication/overview.mdx), [access](access-control/overview.mdx), [hooks](hooks/overview.mdx), [uploads](upload/overview.mdx) and [types](typescript/overview.mdx). These inherited references describe the compatible underlying APIs. Follow [compatibility guidance](project/COMPATIBILITY.md) for package names and release limitations.

For changes to the website template, run `pnpm run check:website`. For a generated site, run its own integration and browser suites against a dedicated test database. Template checks alone cannot cover custom collections.
