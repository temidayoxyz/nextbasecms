'use client'

import type { NextbaseClientReactComponent, SanitizedConfig } from 'nextbase'

import { useTranslation } from '@nextbasecms/ui'
import React from 'react'

export const BeforeLogin: NextbaseClientReactComponent<
  SanitizedConfig['admin']['components']['beforeLogin'][0]
> = () => {
  const translation = useTranslation()

  return (
    <div>
      <h3>{translation.t('general:welcome')}</h3>
      <p>
        This demo is a set up to configure Nextbase for the develop and testing of features. To see a
        product demo of a Nextbase project please visit:{' '}
        <a href="https://cms.example.invalid" rel="noreferrer" target="_blank">
          demo.nextbasecms.com
        </a>
        .
      </p>
    </div>
  )
}
