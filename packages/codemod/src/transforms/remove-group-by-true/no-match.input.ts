import { buildConfig } from 'nextbase'

const groupBy = true

export default buildConfig({
  collections: [
    {
      slug: 'posts',
      groupBy: true,
      fields: [],
    },
  ],
})
