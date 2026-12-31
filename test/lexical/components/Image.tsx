import type { AdminViewServerProps } from 'nextbase'

import React from 'react'

export const Image: React.FC<AdminViewServerProps> = async ({ nextbase }) => {
  const images = await nextbase.find({
    collection: 'uploads',
    limit: 1,
    overrideAccess: true,
  })

  if (!images?.docs?.length) {
    return null
  }

  return (
    <div>
      <h2>This is an image:</h2>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img src={images?.docs?.[0]?.url as string} />
    </div>
  )
}
