import React from 'react'
import './styles.css'

export const metadata = {
  description: 'A Nextbase CMS starter for Next.js.',
  title: 'Nextbase CMS',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
