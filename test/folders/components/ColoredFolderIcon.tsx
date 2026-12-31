'use client'

import type { CollectionIconProps } from 'nextbase'

import { FolderIcon } from '@nextbasecms/ui'
import React from 'react'

import './index.css'

const baseClass = 'colored-folder-icon'

export type ColoredFolderIconProps = { color?: string } & CollectionIconProps

export const ColoredFolderIcon: React.FC<ColoredFolderIconProps> = ({ color, sizeVariant }) => {
  return (
    <span
      className={[baseClass, color ? `${baseClass}--custom-color` : ''].join(' ')}
      style={{ color }}
    >
      <FolderIcon size={sizeVariant === 'small' ? 16 : 24} />
    </span>
  )
}
