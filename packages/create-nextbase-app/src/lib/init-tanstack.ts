import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type { CliArgs, DbType, PackageManager, TanStackAppDetails } from '../types.js'

import { debug } from '../utils/log.js'
import {
  DEFAULT_NEXTBASE_VERSION_TAG,
  resolvePackageVersion,
} from '../utils/resolvePackageVersion.js'
import { getDbPackageName } from './ast/adapter-config.js'
import { preparePackageJson } from './ast/package-json.js'
import { configureNextbaseTsConfig } from './configure-nextbase-tsconfig.js'
import { ensurePnpmBuildApprovals } from './configure-pnpm-builds.js'
import { installPackages } from './install-packages.js'
import { getTanStackAppDetails } from './tanstack/detect.js'
import { applyPreparedWrites, prepareTanStackInit } from './tanstack/prepare.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

type InitTanStackArgs = {
  appDetails?: TanStackAppDetails
  dbType: DbType
  packageManager: PackageManager
  projectDir: string
  templateRoot?: string
} & Pick<CliArgs, '--debug' | '--no-deps' | '--nextbase-version'>

type InitTanStackResult =
  | { nextbaseConfigPath: string; success: true }
  | { reason: string; success: false }

export async function initTanStack(args: InitTanStackArgs): Promise<InitTanStackResult> {
  const appDetailsResult = args.appDetails
    ? { details: args.appDetails, success: true as const }
    : await detectAppDetails({ projectDir: args.projectDir })

  if (!appDetailsResult.success) {
    return appDetailsResult
  }

  const { details: appDetails } = appDetailsResult
  const templateRoot = args.templateRoot ?? resolveTemplateRoot()

  if (args['--debug']) {
    debug(`Using TanStack template files from: ${templateRoot}`)
  }

  const prepared = await prepareTanStackInit({ appDetails, templateRoot })
  if (!prepared.success) {
    return prepared
  }

  const nextbaseVersion = await resolvePackageVersion({
    debug: args['--debug'],
    packageName: 'nextbase',
    versionOrTag: args['--nextbase-version'] ?? DEFAULT_NEXTBASE_VERSION_TAG,
  })
  const requiredDependencies = getRequiredDependencies({
    appDetails,
    dbType: args.dbType,
    nextbaseVersion,
  })
  let writes = prepared.writes
  if (appDetails.kind === 'router-only' || args['--no-deps']) {
    try {
      const packageJsonWrite = preparePackageJson({
        filePath: path.join(args.projectDir, 'package.json'),
        options: {
          addDependencies: args['--no-deps'] ? requiredDependencies : undefined,
          removeDependencies:
            appDetails.kind === 'router-only' ? ['@tanstack/router-plugin'] : undefined,
        },
      })
      writes = [...writes, packageJsonWrite]
    } catch (error) {
      return {
        reason: `Could not prepare package.json: ${error instanceof Error ? error.message : 'Unknown error'}`,
        success: false,
      }
    }
  }

  await applyPreparedWrites({ writes })

  if (!args['--no-deps']) {
    const packagesToInstall = Object.entries(requiredDependencies).map(
      ([packageName, version]) => `${packageName}@${version}`,
    )

    await ensurePnpmBuildApprovals({
      packageManager: args.packageManager,
      projectDir: args.projectDir,
    })

    let installation: { success: boolean }
    try {
      installation = await installPackages({
        packageManager: args.packageManager,
        packagesToInstall,
        projectDir: args.projectDir,
      })
    } catch {
      return { reason: 'Failed to install dependencies', success: false }
    }
    if (!installation.success) {
      return { reason: 'Failed to install dependencies', success: false }
    }
  }

  const nextbaseConfigPath = path.join(appDetails.sourceDir, 'nextbase.config.ts')
  await configureNextbaseTsConfig({
    configPath: path.join(args.projectDir, 'tsconfig.json'),
    nextbaseConfigPath,
  })

  return { nextbaseConfigPath, success: true }
}

async function detectAppDetails({
  projectDir,
}: {
  projectDir: string
}): Promise<{ details: TanStackAppDetails; success: true } | { reason: string; success: false }> {
  const detection = await getTanStackAppDetails({ projectDir })

  if (!detection.detected) {
    return {
      reason: `Could not detect a TanStack application in ${projectDir}.`,
      success: false,
    }
  }

  if (!detection.compatible) {
    return { reason: detection.reason, success: false }
  }

  return { details: detection.details, success: true }
}

function getRequiredDependencies({
  appDetails,
  dbType,
  nextbaseVersion,
}: {
  appDetails: TanStackAppDetails
  dbType: DbType
  nextbaseVersion: string
}): Record<string, string> {
  const dependencies: Record<string, string> = {
    '@nextbasecms/plugin-mcp': nextbaseVersion,
    '@nextbasecms/richtext-lexical': nextbaseVersion,
    '@nextbasecms/tanstack-start': nextbaseVersion,
    '@nextbasecms/ui': nextbaseVersion,
    '@vitejs/plugin-rsc': '^0.5.38',
    [getDbPackageName(dbType)]: nextbaseVersion,
    graphql: '^16.8.1',
    nextbase: nextbaseVersion,
  }

  if (appDetails.kind === 'router-only') {
    dependencies['@tanstack/react-start'] = '^1.169.1'
  }

  return dependencies
}

function resolveTemplateRoot(): string {
  return path.basename(path.dirname(dirname)) === 'dist'
    ? path.resolve(dirname, '../template-tanstack')
    : path.resolve(dirname, '../../../../templates/blank-tanstack/src')
}
