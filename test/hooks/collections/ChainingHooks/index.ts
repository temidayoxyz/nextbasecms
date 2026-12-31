import type { CollectionConfig } from 'nextbase'

export const chainingHooksSlug = 'chaining-hooks'

const AppendTextHook = ({ doc }) => ({
  ...doc,
  text: `${doc.text}!`,
})

const ChainingHooks: CollectionConfig = {
  slug: chainingHooksSlug,
  hooks: {
    afterRead: [AppendTextHook, AppendTextHook],
  },
  fields: [
    {
      type: 'text',
      name: 'text',
    },
  ],
  versions: false,
}

export default ChainingHooks
