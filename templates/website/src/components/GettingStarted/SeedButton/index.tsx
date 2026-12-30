'use client'

import React, { useState } from 'react'

import { onboarding } from '../i18n'
import './index.css'

export const SeedButton: React.FC = () => {
  const copy = onboarding.en
  const [status, setStatus] = useState<'idle' | 'pending' | 'complete' | 'conflict' | 'failed'>(
    'idle',
  )

  async function addSamples() {
    if (status !== 'idle') return
    setStatus('pending')
    try {
      const result = await fetch('/next/seed', { method: 'POST', credentials: 'same-origin' })
      setStatus(result.ok ? 'complete' : result.status === 409 ? 'conflict' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div>
      <button
        className="seedButton"
        type="button"
        onClick={addSamples}
        disabled={status !== 'idle'}
      >
        {copy.sample}
      </button>
      <div role="status">{status !== 'idle' && copy[status]}</div>
    </div>
  )
}
