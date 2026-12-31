import { headers as getHeaders } from 'next/headers.js'
import Image from 'next/image'
import { getNextbase } from 'nextbase'
import React from 'react'
import { fileURLToPath } from 'url'

import config from '@/nextbase.config'
import './styles.css'

export default async function HomePage() {
  const headers = await getHeaders()
  const nextbaseConfig = await config
  const nextbase = await getNextbase({ config: nextbaseConfig })
  const { user } = await nextbase.auth({ headers })

  const fileURL = `vscode://file/${fileURLToPath(import.meta.url)}`

  return (
    <div className="home">
      <div className="content">
        <picture>
          <source srcSet="/nextbase-app.png" />
          <Image
            alt="Nextbase CMS"
            height={65}
            src="/nextbase-app.png"
            width={65}
          />
        </picture>
        {!user || !('email' in user) ? (
          <h1>Welcome to your new project.</h1>
        ) : (
          <h1>Welcome back, {user.email}</h1>
        )}
        <div className="links">
          <a
            className="admin"
            href={nextbaseConfig.routes.admin}
            rel="noopener noreferrer"
            target="_blank"
          >
            Go to admin panel
          </a>
          <a
            className="docs"
            href="/guide.txt"
            rel="noopener noreferrer"
            target="_blank"
          >
            Documentation
          </a>
        </div>
      </div>
      <div className="footer">
        <p>Update this page by editing</p>
        <a className="codeLink" href={fileURL}>
          <code>app/(frontend)/page.tsx</code>
        </a>
      </div>
    </div>
  )
}
