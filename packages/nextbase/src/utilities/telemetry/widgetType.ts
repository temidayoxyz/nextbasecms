import type { NextbaseComponent } from '../../config/types.js'

import { parseNextbaseComponent } from '../../cli/commands/generateImportMap/utilities/parseNextbaseComponent.js'

export type TelemetryWidgetType =
  | 'activity'
  | 'collection-query'
  | 'collections'
  | 'custom'
  | 'upload-dropzone'
  | 'welcome'

export const getTelemetryWidgetType = ({
  component,
}: {
  component: NextbaseComponent
}): null | TelemetryWidgetType => {
  if (!component) {
    return null
  }
  const { exportName, path } = parseNextbaseComponent(component)
  const reference = exportName === 'default' ? path : `${path}#${exportName}`

  return SYSTEM_WIDGET_TYPES.get(reference) ?? 'custom'
}

const SYSTEM_WIDGET_TYPES = new Map<string, TelemetryWidgetType>([
  ['@nextbasecms/ui/rsc#ActivityWidget', 'activity'],
  ['@nextbasecms/ui/rsc#CollectionCards', 'collections'],
  ['@nextbasecms/ui/rsc#CollectionQueryWidget', 'collection-query'],
  ['@nextbasecms/ui/rsc#UploadDropzoneWidget', 'upload-dropzone'],
  ['@nextbasecms/ui/rsc#WelcomeWidget', 'welcome'],
])
