import React from 'react'

import { SeedButton } from './SeedButton'
import './index.css'

const baseClass = 'getting-started'

const GettingStarted: React.FC = () => {
  return (
    <section className={`card ${baseClass}`}>
      <h2 className={`${baseClass}__heading`}>Get started with your new site</h2>
      <ol className={`${baseClass}__instructions`}>
        <li>
          <SeedButton />
          {' with a few pages, posts, and projects to jump-start your new site, then '}
          <a href="/" target="_blank">
            visit your website
          </a>
          {' to see the results.'}
        </li>
        <li>
          Review the fields in <code>src/collections</code> before adding your own content.
        </li>
        <li>
          Commit and push your changes to the repository to trigger a redeployment of your project.
        </li>
      </ol>
      <p className={`${baseClass}__tip`}>
        Remove this widget with <strong>Edit Dashboard</strong>.
      </p>
    </section>
  )
}

export default GettingStarted
