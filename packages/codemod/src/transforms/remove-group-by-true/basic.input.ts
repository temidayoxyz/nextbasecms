import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [
    {
      slug: 'posts',
      admin: {
        groupBy: true,
        useAsTitle: 'title',
      },
      fields: [],
    },
    {
      slug: 'pages',
      admin: { groupBy: false },
      fields: [],
    },
  ],
})
