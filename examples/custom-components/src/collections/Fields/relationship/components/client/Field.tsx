'use client'
import type { RelationshipFieldClientProps } from 'nextbase'

import { RelationshipField } from '@nextbasecms/ui'
import React from 'react'

export const CustomRelationshipFieldClient: React.FC<RelationshipFieldClientProps> = (props) => {
  return <RelationshipField {...props} />
}
