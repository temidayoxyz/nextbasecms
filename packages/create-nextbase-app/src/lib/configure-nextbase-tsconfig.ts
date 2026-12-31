import { parse, stringify } from 'comment-json'
import fse from 'fs-extra'
import path from 'node:path'

import { warning } from '../utils/log.js'

type TsConfig = {
  compilerOptions?: {
    baseUrl?: string
    paths?: Record<string, string[]>
  }
}

export async function configureNextbaseTsConfig({
  configPath,
  nextbaseConfigPath,
}: {
  configPath: string
  nextbaseConfigPath: string
}): Promise<void> {
  if (!(await fse.pathExists(configPath))) {
    warning('Could not find tsconfig.json to add @nextbase-config path.')
    return
  }

  const content = await fse.readFile(configPath, 'utf8')
  const tsConfig = parse(content) as TsConfig

  tsConfig.compilerOptions ??= {}
  tsConfig.compilerOptions.paths ??= {}

  if (tsConfig.compilerOptions.paths['@nextbase-config']) {
    return
  }

  const baseUrlPath = path.resolve(
    path.dirname(configPath),
    tsConfig.compilerOptions.baseUrl ?? '.',
  )
  const relativeNextbaseConfigPath = path
    .relative(baseUrlPath, nextbaseConfigPath)
    .split(path.sep)
    .join('/')
  const nextbaseAliasPath = relativeNextbaseConfigPath.startsWith('.')
    ? relativeNextbaseConfigPath
    : `./${relativeNextbaseConfigPath}`

  tsConfig.compilerOptions.paths['@nextbase-config'] = [nextbaseAliasPath]
  await fse.writeFile(configPath, stringify(tsConfig, null, 2), 'utf8')
}
