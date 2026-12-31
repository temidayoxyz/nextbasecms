'use client'

import type { DefaultCellComponentProps } from 'nextbase'

import React from 'react'

export const CustomCell: React.FC<DefaultCellComponentProps> = (props) => {
  return <div>{`Custom cell: ${props?.rowData?.customCell || 'No data'}`}</div>
}
