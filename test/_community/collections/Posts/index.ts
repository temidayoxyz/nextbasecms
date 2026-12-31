import type { CollectionConfig } from 'nextbase'

import { nextbaseEditor } from '@nextbasecms/richtext-lexical'

export const postsSlug = 'posts'

export const PostsCollection: CollectionConfig = {
  slug: postsSlug,
  admin: {
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'content',
      type: 'richText',
      editor: nextbaseEditor({
        blocks: [{ slug: 'note', fields: [{ name: 'text', type: 'textarea', required: true }] }],
      }),
    },
    { name: 'slug', type: 'slug', useAsSlug: 'title', admin: { position: 'sidebar' } },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
      defaultValue: ({ user }) => user?.id,
    },
    { name: 'excerpt', type: 'textarea', admin: { position: 'sidebar' } },
    {
      name: 'seo',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
      ],
    },
  ],
  versions: { drafts: { autosave: { interval: 1200 }, schedulePublish: true }, maxPerDoc: 50 },
}
