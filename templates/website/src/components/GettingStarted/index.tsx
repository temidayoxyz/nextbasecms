import React from 'react'

import { onboarding } from './i18n'
import { SeedButton } from './SeedButton'
import './index.css'

const GettingStarted: React.FC = () => {
  const copy = onboarding.en
  const allowSamples =
    process.env.NODE_ENV !== 'production' && process.env.NEXTBASE_ENABLE_SEED === 'true'

  return (
    <section className="card getting-started">
      <h2 className="getting-started__heading">{copy.title}</h2>
      <ol className="getting-started__instructions">
        <li>{copy.create}</li>
        <li>{copy.preview}</li>
        <li>{copy.publish}</li>
      </ol>
      <a href="/">{copy.visit}</a>
      {allowSamples && <SeedButton />}
    </section>
  )
}

export default GettingStarted
