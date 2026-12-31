import type { AdminViewServerProps } from 'nextbase'

import { ArrowIcon, Button } from '@nextbasecms/ui'
import { MinimalTemplate } from '@nextbasecms/ui/rsc'
import { formatAdminURL } from 'nextbase/shared'
import React from 'react'

import { UploadFormTestClient } from './index.client.js'
import './index.css'

export function UploadFormTestView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  const { nextbase } = req

  const serverURL = nextbase.config.serverURL

  return (
    <MinimalTemplate>
      <UploadFormTestViewAsync nextbase={nextbase} serverURL={serverURL} />
    </MinimalTemplate>
  )
}

async function UploadFormTestViewAsync({
  nextbase,
  serverURL,
}: {
  nextbase: AdminViewServerProps['initPageResult']['req']['nextbase']
  serverURL: string
}) {
  const dashboardURL = formatAdminURL({
    adminRoute: nextbase.config.routes.admin,
    path: '/',
  })

  const { docs } = await nextbase.find({
    collection: 'forms',
    depth: 0,
    limit: 100,
    overrideAccess: true,
    pagination: false,
  })

  const uploadForms = docs.filter((form) =>
    form.fields?.some((field) => field.blockType === 'upload'),
  )

  return (
    <div className="upload-form-test__view">
      <Button
        buttonStyle="secondary"
        className="upload-form-test__back-button"
        el="link"
        icon={<ArrowIcon className="upload-form-test__back-icon" size={16} />}
        iconPosition="left"
        margin={false}
        to={dashboardURL}
      >
        Back to Dashboard
      </Button>
      <h1 className="upload-form-test__title">Upload Form Test</h1>
      <p className="upload-form-test__description">
        Use the forms below to test file uploads via the Nextbase REST API.
      </p>
      <UploadFormTestClient forms={uploadForms} serverURL={serverURL} />
    </div>
  )
}
