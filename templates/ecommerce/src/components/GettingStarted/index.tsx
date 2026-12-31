import React from 'react'

import { SeedButton } from './SeedButton'
import './index.css'

const baseClass = 'getting-started'

export const GettingStarted: React.FC = () => {
  const allowSamples =
    process.env.NODE_ENV !== 'production' && process.env.NEXTBASE_ENABLE_SEED === 'true'
  return (
    <section className={`card ${baseClass}`}>
      <h2 className={`${baseClass}__heading`}>Get started with your new store</h2>
      <ol className={`${baseClass}__instructions`}>
        {allowSamples && (
          <li>
            <SeedButton />
            {' with a few products and pages to jump-start your new project, then '}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">visit your website</a>
            {' to see the results.'}
          </li>
        )}
        <li>
          {'Head over to '}
          <a
            href="https://dashboard.stripe.com/test/apikeys"
            rel="noopener noreferrer"
            target="_blank"
          >
            Stripe to obtain your API Keys
          </a>
          {
            '. Create a new account if needed, then copy them into your environment variables and restart your server. See the '
          }
          <a href="/stripe-setup.txt" rel="noopener noreferrer" target="_blank">
            Stripe setup guide
          </a>
          {' for more details.'}
        </li>
        <li>
          Review the fields in <code>src/collections</code> before adding your own content.
        </li>
      </ol>
      <p className={`${baseClass}__tip`}>
        Remove this widget with <strong>Edit Dashboard</strong>.
      </p>
    </section>
  )
}
