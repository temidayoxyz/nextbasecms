import fse from 'fs-extra'
import globby from 'globby'
import path from 'path'

import type { DbType, StorageAdapterType } from '../types.js'

import { warning } from '../utils/log.js'
import { updatePackageJson } from './ast/package-json.js'
import { configureNextbaseConfig as configureNextbaseConfigAST } from './ast/nextbase-config.js'

/** Get default env var name for db type */
function getEnvVarName(dbType: DbType, customEnvName?: string): string {
  if (customEnvName) {
    return customEnvName
  }
  // Default env var names per adapter type
  if (dbType === 'vercel-postgres') {
    return 'POSTGRES_URL'
  }
  return 'DATABASE_URL'
}

/** Update nextbase config with necessary imports and adapters */
export async function configureNextbaseConfig(args: {
  dbType?: DbType
  envNames?: {
    dbUri: string
  }
  packageJsonName?: string
  projectDirOrConfigPath: { nextbaseConfigPath: string } | { projectDir: string }
  sharp?: boolean
  storageAdapter?: StorageAdapterType
}): Promise<void> {
  if (!args.dbType) {
    return
  }

  // Update package.json
  const packageJsonPath =
    'projectDir' in args.projectDirOrConfigPath &&
    path.resolve(args.projectDirOrConfigPath.projectDir, 'package.json')

  if (packageJsonPath && fse.existsSync(packageJsonPath)) {
    try {
      updatePackageJson(packageJsonPath, {
        databaseAdapter: args.dbType,
        packageName: args.packageJsonName,
        removeSharp: args.sharp === false,
        storageAdapter: args.storageAdapter,
      })
    } catch (err: unknown) {
      warning(`Unable to configure the CMS in package.json`)
      warning(err instanceof Error ? err.message : '')
    }
  }

  // Update nextbase.config.ts
  try {
    let nextbaseConfigPath: string | undefined
    if (!('nextbaseConfigPath' in args.projectDirOrConfigPath)) {
      nextbaseConfigPath = (
        await globby('**/nextbase.config.ts', {
          absolute: true,
          cwd: args.projectDirOrConfigPath.projectDir,
        })
      )?.[0]
    } else {
      nextbaseConfigPath = args.projectDirOrConfigPath.nextbaseConfigPath
    }

    if (!nextbaseConfigPath) {
      warning('Unable to update nextbase.config.ts with plugins. Could not find nextbase.config.ts.')
      return
    }

    const envVarName = getEnvVarName(args.dbType, args.envNames?.dbUri)

    const result = await configureNextbaseConfigAST(nextbaseConfigPath, {
      db: {
        type: args.dbType,
        envVarName,
      },
      formatWithOxfmt: true,
      removeSharp: args.sharp === false,
      storage: args.storageAdapter,
      validateStructure: false,
    })

    if (!result.success && result.error) {
      warning(`Unable to update nextbase.config.ts: ${result.error.userMessage}`)
    }
  } catch (err: unknown) {
    warning(
      `Unable to update nextbase.config.ts with plugins: ${err instanceof Error ? err.message : ''}`,
    )
  }
}
