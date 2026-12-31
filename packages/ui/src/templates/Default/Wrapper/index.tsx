'use client'
import React from 'react'

import { useNav } from '../../../elements/Nav/context.js'
import { SkipToContent } from '../../../elements/SkipToContent/index.js'
import { useConfig } from '../../../providers/Config/index.js'
import './index.css'
import './publishing.css'

export const Wrapper: React.FC<{
  baseClass?: string
  children?: React.ReactNode
  className?: string
}> = (props) => {
  const { baseClass, children, className } = props
  const { hydrated, navOpen } = useNav()
  const { config } = useConfig()

  return (
    <div
      className={[
        baseClass,
        className,
        config.admin.custom?.publishingWorkspace && 'pub-shell',
        navOpen && `${baseClass}--nav-open`,
        hydrated && `${baseClass}--nav-hydrated`,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <SkipToContent />
      {children}
    </div>
  )
}
