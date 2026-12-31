import type { CollectionSlug, WidgetServerProps } from 'nextbase'

import { isEntityHidden } from 'nextbase'
import React from 'react'

// eslint-disable-next-line nextbase/no-imports-from-exports-dir -- Server component must reference exports dir for proper client boundary
import { UploadDropzoneWidgetClient } from '../../exports/client/index.js'
import '../../elements/Card/index.css'
import './index.css'

type UploadDropzoneWidgetData = {
  excludedCollections?: CollectionSlug[]
}

/**
 * @internal - may change or be removed without a major version bump
 */
export function UploadDropzoneWidget({
  permissions,
  req,
  widgetData,
}: WidgetServerProps<{ data?: UploadDropzoneWidgetData }>) {
  const { i18n, nextbase } = req
  const uploadCollections = Object.values(nextbase.collections)
    .map(({ config }) => config)
    .filter(
      (collection) =>
        collection.upload &&
        collection.upload.bulkUpload !== false &&
        !isEntityHidden({ hidden: collection.admin?.hidden, user: req.user }),
    )
  const excludedCollections = new Set(widgetData?.excludedCollections ?? [])
  const selectedCollections = uploadCollections.filter(
    (collection) => !excludedCollections.has(collection.slug),
  )
  const permittedCollections = selectedCollections.filter(
    (collection) => permissions?.collections?.[collection.slug]?.create,
  )
  const title = i18n.t('dashboard:widgetUploadFiles')

  if (!selectedCollections.length) {
    return (
      <section aria-label={title} className="card upload-dropzone-widget">
        <p className="upload-dropzone-widget__message">
          {i18n.t('dashboard:widgetCollectionRequired')}
        </p>
      </section>
    )
  }

  if (!permittedCollections.length) {
    return (
      <section aria-label={title} className="card upload-dropzone-widget">
        <p className="upload-dropzone-widget__message">
          {i18n.t('error:notAllowedToPerformAction')}
        </p>
      </section>
    )
  }

  return (
    <section aria-label={title} className="card upload-dropzone-widget">
      <UploadDropzoneWidgetClient
        collections={permittedCollections.map((collection) => ({
          slug: collection.slug,
          mimeTypes: collection.upload.mimeTypes,
        }))}
      />
    </section>
  )
}
