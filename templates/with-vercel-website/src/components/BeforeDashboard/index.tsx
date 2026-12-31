import { Banner } from '@nextbasecms/ui/elements/Banner'
import React from 'react'

import { SeedButton } from './SeedButton'
import './index.css'

const baseClass = 'before-dashboard'

const BeforeDashboard: React.FC = () => {
  const allowSamples =
    process.env.NODE_ENV !== 'production' && process.env.NEXTBASE_ENABLE_SEED === 'true'
  return (
    <div className={baseClass}>
      <Banner className={`${baseClass}__banner`} type="success">
        <h4>Welcome to your dashboard!</h4>
      </Banner>
      Here&apos;s what to do next:
      <ul className={`${baseClass}__instructions`}>
        {allowSamples && (
          <li>
            <SeedButton />
            {' with a few pages, posts, and projects to jump-start your new site, then '}
            <a href="/" target="_blank">
              visit your website
            </a>
            {' to see the results.'}
          </li>
        )}
        <li>
          Review the fields in <code>src/collections</code> before adding your own content.
        </li>
        <li>
          Commit and push your changes to the repository to trigger a redeployment of your project.
        </li>
      </ul>
      Remove this panel from the admin components in your CMS configuration.
    </div>
  )
}

export default BeforeDashboard
