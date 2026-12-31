import { execSync } from 'child_process'
import ciInfo from 'ci-info'
import { randomBytes } from 'crypto'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import type { Nextbase } from '../../types/index.js'
import type { AdminInitEvent } from './events/adminInit.js'
import type { ServerInitEvent } from './events/serverInit.js'
import type { FeatureInfo } from './featureInfo/types.js'
import type { FigmaProduct, ProjectCohort } from './getProjectContext.js'

import { findUp } from '../findUp.js'
import { Conf } from './conf/index.js'
import { getFeatureInfo } from './featureInfo/getFeatureInfo.js'
import { getProjectContext } from './getProjectContext.js'
import { oneWayHash } from './oneWayHash.js'

export type BaseEvent = {
  ciName: null | string
  dbAdapter: string
  emailAdapter: null | string
  envID: string
  figmaProduct?: FigmaProduct
  frameworkAdapter: 'next' | 'tanstack-start' | 'unknown'
  isCI: boolean
  locales: string[]
  localizationDefaultLocale: null | string
  localizationEnabled: boolean
  nodeEnv: string
  nodeVersion: string
  nextbaseVersion: string
  /** Slugs of installed first-party (`@nextbasecms/`) plugins. */
  plugins: string[]
  projectCohorts: ProjectCohort[]
  projectID: string
  projectIDSource: 'cwd' | 'git' | 'packageJSON' | 'serverURL'
  /** Measurement revision; reports without this field use legacy definitions. */
  telemetryRevision: number
  uploadAdapters: string[]
} & FeatureInfo

type PackageJSON = {
  dependencies: Record<string, string | undefined>
  name: string
}

type TelemetryEvent = AdminInitEvent | ServerInitEvent

type Args<TEvent extends { type: string } = TelemetryEvent> = {
  event: TEvent
  nextbase: Nextbase
}

let baseEvent: BaseEvent | null = null

export const sendTelemetryEvent = async <TEvent extends { type: string }>({
  event,
  nextbase,
}: Args<TEvent>): Promise<void> => {
  try {
    const disabled = ['1', 'true'].includes(process.env.NEXTBASE_TELEMETRY_DISABLED ?? '')
    if (nextbase.config.telemetry === true && !disabled) {
      const endpoint = process.env.NEXTBASE_TELEMETRY_ENDPOINT
      const debug = process.env.NEXTBASE_TELEMETRY_DEBUG
      if (!endpoint && !debug) return
      const destination = endpoint ? new URL(endpoint) : undefined
      if (
        destination &&
        (destination.protocol !== 'https:' || destination.username || destination.password)
      )
        return
      const { packageJSON, packageJSONPath } = await getPackageJSON()

      // Only generate the base event once
      if (!baseEvent) {
        const { projectID, source: projectIDSource } = getProjectID(nextbase, packageJSON!)
        const plugins = getInstalledPluginSlugs(nextbase)
        const packages = Object.keys(packageJSON!.dependencies ?? {})
        baseEvent = {
          ciName: ciInfo.isCI ? ciInfo.name : null,
          envID: getEnvID(),
          isCI: ciInfo.isCI,
          nodeEnv: process.env.NODE_ENV || 'development',
          nodeVersion: process.version,
          nextbaseVersion: await getNextbaseVersion(),
          projectID,
          projectIDSource,
          telemetryRevision: 1,
          ...getProjectContext({
            packages,
            nextbase,
            plugins,
          }),
          frameworkAdapter: getFrameworkAdapter(packages),
          ...getFeatureInfo(nextbase.config),
          ...getLocalizationInfo(nextbase),
          dbAdapter: nextbase.db.name,
          emailAdapter: nextbase.email?.name || null,
          plugins,
          uploadAdapters: nextbase.config.upload.adapters,
        }
      }

      if (debug || !destination) {
        nextbase.logger.info({
          event: { ...baseEvent, ...event, packageJSONPath },
          msg: 'Telemetry Event',
        })
        return
      }

      await fetch(destination, {
        redirect: 'error',
        body: JSON.stringify({ ...baseEvent, ...event }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'post',
      })
    }
  } catch (_) {
    // Eat any errors in sending telemetry event
  }
}

/**
 * This is a quasi-persistent identifier used to dedupe recurring events. It's
 * generated from random data and completely anonymous.
 */
const getEnvID = (): string => {
  const conf = new Conf()
  const ENV_ID = 'envID'

  const val = conf.get(ENV_ID)
  if (val) {
    return val as string
  }

  const generated = randomBytes(32).toString('hex')
  conf.set(ENV_ID, generated)
  return generated
}

const getProjectID = (
  nextbase: Nextbase,
  packageJSON: PackageJSON,
): { projectID: string; source: BaseEvent['projectIDSource'] } => {
  const gitID = getGitID(nextbase)
  if (gitID) {
    return { projectID: oneWayHash(gitID, nextbase.secret), source: 'git' }
  }

  const packageJSONID = getPackageJSONID(nextbase, packageJSON)
  if (packageJSONID) {
    return { projectID: oneWayHash(packageJSONID, nextbase.secret), source: 'packageJSON' }
  }

  const serverURL = nextbase.config.serverURL
  if (serverURL) {
    return { projectID: oneWayHash(serverURL, nextbase.secret), source: 'serverURL' }
  }

  const cwd = process.cwd()
  return { projectID: oneWayHash(cwd, nextbase.secret), source: 'cwd' }
}

const getGitID = (nextbase: Nextbase) => {
  try {
    const originBuffer = execSync('git config --local --get remote.origin.url', {
      stdio: 'pipe',
      timeout: 1000,
    })

    return oneWayHash(String(originBuffer).trim(), nextbase.secret)
  } catch (_) {
    return null
  }
}

const getPackageJSON = async (): Promise<{
  packageJSON?: PackageJSON
  packageJSONPath: string
}> => {
  let packageJSONPath = path.resolve(process.cwd(), 'package.json')

  if (!fs.existsSync(packageJSONPath)) {
    // Old logic
    const filename = fileURLToPath(import.meta.url)
    const dirname = path.dirname(filename)
    packageJSONPath = (await findUp({
      dir: dirname,
      fileNames: ['package.json'],
    }))!
  }

  const jsonContentString = await fs.promises.readFile(packageJSONPath, 'utf-8')
  const jsonContent: PackageJSON = JSON.parse(jsonContentString)
  return { packageJSON: jsonContent, packageJSONPath }
}

const getPackageJSONID = (nextbase: Nextbase, packageJSON: PackageJSON): string => {
  return oneWayHash(packageJSON.name, nextbase.secret)
}

export const getNextbaseVersion = async (): Promise<string> => {
  try {
    const { default: packageJSON } = await import('../../../package.json', {
      with: { type: 'json' },
    })

    return packageJSON.version
  } catch (_) {
    // Keep the remaining measurements when the running version cannot be resolved.
    return ''
  }
}

const getFrameworkAdapter = (packages: string[]): 'next' | 'tanstack-start' | 'unknown' => {
  if (packages.includes('@nextbasecms/tanstack-start')) {
    return 'tanstack-start'
  }

  if (packages.includes('@nextbasecms/next')) {
    return 'next'
  }

  return 'unknown'
}

/**
 * Slugs of installed first-party (`@nextbasecms/`) plugins. Custom plugin slugs
 * are author-defined and can leak project details, so they are never collected.
 */
export const getInstalledPluginSlugs = (nextbase: Nextbase): string[] =>
  (nextbase.config.plugins ?? [])
    .map((plugin) => plugin.slug)
    .filter((slug): slug is string => typeof slug === 'string' && slug.startsWith('@nextbasecms/'))

export const getLocalizationInfo = (
  nextbase: Nextbase,
): Pick<BaseEvent, 'locales' | 'localizationDefaultLocale' | 'localizationEnabled'> => {
  if (!nextbase.config.localization) {
    return {
      locales: [],
      localizationDefaultLocale: null,
      localizationEnabled: false,
    }
  }

  return {
    locales: nextbase.config.localization.localeCodes,
    localizationDefaultLocale: nextbase.config.localization.defaultLocale,
    localizationEnabled: true,
  }
}
