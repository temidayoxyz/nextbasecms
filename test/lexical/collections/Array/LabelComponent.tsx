'use client'

import type { NextbaseClientReactComponent, RowLabelComponent } from 'nextbase'

import { useRowLabel } from '@nextbasecms/ui'
import React from 'react'

export const ArrayRowLabel: NextbaseClientReactComponent<RowLabelComponent> = () => {
  const { data } = useRowLabel<{ title: string }>()
  return (
    <div id="custom-array-row-label" style={{ color: 'coral', textTransform: 'uppercase' }}>
      {data.title || 'Untitled'}
    </div>
  )
}
