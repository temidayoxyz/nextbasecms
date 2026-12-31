import type { Config, Nextbase } from 'nextbase'

import type { Post } from '../nextbase-types.js'

import { devUser } from '../../credentials.js'
import { folderSlug } from '../shared.js'

async function createPost(
  nextbase: Nextbase,
  { title, folder }: { folder?: string; title: string },
): Promise<Post> {
  return nextbase.create({
    collection: 'posts',
    data: {
      title,
      folder,
    },
    overrideAccess: true,
  })
}

async function createFolder(
  nextbase: Nextbase,
  { name, folder }: { folder?: string; name: string },
): Promise<{ folder?: string; id: string; name: string }> {
  return nextbase.create({
    collection: folderSlug,
    data: {
      name,
      folder,
    },
    overrideAccess: true,
  })
}

export const seed: NonNullable<Config['onInit']> = async (nextbase) => {
  await nextbase.create({
    collection: 'users',
    data: {
      email: devUser.email,
      password: devUser.password,
    },
    overrideAccess: true,
  })

  for (let i = 0; i < 12; i++) {
    await createPost(nextbase, {
      title: `Post ${i}`,
      folder: undefined,
    })
  }

  for (let i = 0; i < 12; i++) {
    await createFolder(nextbase, {
      name: `Folder ${i}`,
      folder: undefined,
    })
  }
}
