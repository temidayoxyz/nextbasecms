import type { NextbaseComponent } from '../../../../config/types.js'
import type { ImportMap } from '../generateImportMap.js'

import { parseNextbaseComponent } from './parseNextbaseComponent.js'

export const getFromImportMap = <TOutput>(args: {
  importMap: ImportMap
  NextbaseComponent: NextbaseComponent
  schemaPath?: string
  silent?: boolean
}): TOutput => {
  const { importMap, NextbaseComponent, schemaPath, silent } = args

  const { exportName, path } = parseNextbaseComponent(NextbaseComponent)

  const key = path + '#' + exportName

  const importMapEntry = importMap[key]

  if (!importMapEntry && !silent) {
    // eslint-disable-next-line no-console
    console.error(
      `getFromImportMap: NextbaseComponent not found in importMap`,
      {
        key,
        NextbaseComponent,
        schemaPath,
      },
      'You may need to run the `nextbase generate:importmap` command to generate the importMap ahead of runtime.',
    )
  }

  return importMapEntry
}
