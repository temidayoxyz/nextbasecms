import type { WidgetServerProps } from 'nextbase'

import { CollectionCardsClient } from '@nextbasecms/ui'
import { getCollectionCardsData } from '@nextbasecms/ui/server'
import React from 'react'

export async function CollectionCards(props: WidgetServerProps) {
  const data = await getCollectionCardsData(props.req)

  return <CollectionCardsClient {...data} />
}
