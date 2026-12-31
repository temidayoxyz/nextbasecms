import fse from 'fs-extra'
import path from 'path'

import { toCamelCase, toPascalCase } from '../utils/casing.js'

/**
 * Configures a plugin project by updating all package name placeholders to projectName
 */
export const configurePluginProject = ({
  projectDirPath,
  projectName,
}: {
  projectDirPath: string
  projectName: string
}) => {
  const devNextbaseConfigPath = path.resolve(projectDirPath, './dev/nextbase.config.ts')
  const devTsConfigPath = path.resolve(projectDirPath, './dev/tsconfig.json')
  const indexTsPath = path.resolve(projectDirPath, './src/index.ts')
  const devImportMapPath = path.resolve(projectDirPath, './dev/app/(nextbase)/admin/importMap.js')

  const devNextbaseConfig = fse.readFileSync(devNextbaseConfigPath, 'utf8')
  const devTsConfig = fse.readFileSync(devTsConfigPath, 'utf8')
  const indexTs = fse.readFileSync(indexTsPath, 'utf-8')
  const devImportMap = fse.readFileSync(devImportMapPath, 'utf-8')

  const updatedTsConfig = devTsConfig.replaceAll('plugin-package-name-placeholder', projectName)
  const updatedImportMap = devImportMap.replaceAll('plugin-package-name-placeholder', projectName)
  let updatedIndexTs = indexTs.replaceAll('plugin-package-name-placeholder', projectName)

  const pluginExportVariableName = toCamelCase(projectName)

  updatedIndexTs = updatedIndexTs.replace(
    'export const myPlugin',
    `export const ${pluginExportVariableName}`,
  )

  updatedIndexTs = updatedIndexTs.replaceAll('MyPluginConfig', `${toPascalCase(projectName)}Config`)

  let updatedNextbaseConfig = devNextbaseConfig.replace(
    'plugin-package-name-placeholder',
    projectName,
  )

  updatedNextbaseConfig = updatedNextbaseConfig.replaceAll('myPlugin', pluginExportVariableName)

  fse.writeFileSync(devNextbaseConfigPath, updatedNextbaseConfig)
  fse.writeFileSync(devTsConfigPath, updatedTsConfig)
  fse.writeFileSync(indexTsPath, updatedIndexTs)
  fse.writeFileSync(devImportMapPath, updatedImportMap)
}
