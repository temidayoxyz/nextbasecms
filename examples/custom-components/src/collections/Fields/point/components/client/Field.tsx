'use client'
import type { PointFieldClientProps } from 'nextbase'

import { PointField } from '@nextbasecms/ui'
import React from 'react'

export const CustomPointFieldClient: React.FC<PointFieldClientProps> = (props) => {
  return <PointField {...props} />
}
