import React from 'react'

import { brandName, mark, word } from '../brand.js'

export const NextbaseLogo: React.FC = () => (
  <svg
    aria-label={brandName}
    className="graphic-logo"
    fill="var(--color-text, currentColor)"
    height="32"
    role="img"
    viewBox="0 0 172 32"
    width="172"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d={mark} />
    <path d={word} fillRule="evenodd" transform="translate(40)" />
  </svg>
)
