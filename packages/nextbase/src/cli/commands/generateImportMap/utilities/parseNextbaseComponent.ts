import type { NextbaseComponent } from '../../../../config/types.js'

export function parseNextbaseComponent(NextbaseComponent: NextbaseComponent): {
  exportName: string
  path: string
} {
  if (!NextbaseComponent) {
    return null!
  }

  const pathAndMaybeExport =
    typeof NextbaseComponent === 'string' ? NextbaseComponent : NextbaseComponent.path

  let path: string
  let exportName: string

  if (pathAndMaybeExport.includes('#')) {
    ;[path, exportName] = pathAndMaybeExport.split('#', 2) as [string, string]
  } else {
    path = pathAndMaybeExport
    exportName = 'default'
  }

  if (typeof NextbaseComponent === 'object' && NextbaseComponent.exportName) {
    exportName = NextbaseComponent.exportName
  }

  return { exportName, path }
}
