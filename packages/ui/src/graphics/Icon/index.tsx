import React from 'react'

import { mark } from '../brand.js'

export const NextbaseIcon: React.FC<{
  fill?: string
}> = ({ fill }) => (
  <svg
    aria-hidden="true"
    className="graphic-icon"
    height="100%"
    viewBox="0 0 32 32"
    width="100%"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d={mark} fill={fill || 'var(--color-icon, currentColor)'} />
  </svg>
)
