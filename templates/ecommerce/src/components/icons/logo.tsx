import clsx from 'clsx'
import React from 'react'

export function LogoIcon(props: React.ComponentProps<'svg'>) {
  return (
    <svg
      aria-label="Nextbase CMS"
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      className={clsx('h-4 w-4 fill-black dark:fill-white', props.className)}
    >
      <path d="M2 30V2h6l16 18v-8h6v18h-6L8 12v18ZM24 2h6v6h-6Z" />
    </svg>
  )
}
