import { defineAction } from 'astro:actions'
import { z } from 'astro:schema'
import { getNextbase } from 'nextbase'
import { config } from 'nextbase-app'

export const server = {
  addPost: defineAction({
    input: z.object({
      title: z.string(),
    }),
    accept: 'json',
    handler: async (input) => {
      const nextbase = await getNextbase({ config })
      return nextbase.create({ collection: 'posts', data: input, overrideAccess: true })
    },
  }),
  deletePost: defineAction({
    input: z.object({
      id: z.string(),
    }),
    accept: 'json',
    handler: async (input) => {
      const nextbase = await getNextbase({ config })
      return nextbase.delete({ collection: 'posts', id: input.id, overrideAccess: true })
    },
  }),
}
