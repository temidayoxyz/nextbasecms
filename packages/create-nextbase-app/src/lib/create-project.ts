import { sourceRepository } from './starter-source.js'
import * as p from '@clack/prompts'
import slugify from '@sindresorhus/slugify'
import chalk from 'chalk'
import execa from 'execa'
import fse from 'fs-extra'
import { fileURLToPath } from 'node:url'
import path from 'path'

import type {
  CliArgs,
  DbDetails,
  PackageManager,
  ProjectExample,
  ProjectTemplate,
} from '../types.js'

import { nextbasePackageNames } from '../upgrade-shared/nextbase-package-names.js'
import { tryInitRepoAndCommit } from '../utils/git.js'
import { debug, error, info, warning } from '../utils/log.js'
import {
  DEFAULT_NEXTBASE_VERSION_TAG,
  resolvePackageVersion,
} from '../utils/resolvePackageVersion.js'
import { buildAgentConfigFiles } from './agent-config.js'
import { configureNextbaseConfig } from './configure-nextbase-config.js'
import { configurePluginProject } from './configure-plugin-project.js'
import { ensurePnpmBuildApprovals } from './configure-pnpm-builds.js'
import { downloadExample } from './download-example.js'
import { downloadTemplate } from './download-template.js'
import { generateSecret } from './generate-secret.js'
import { getInstallCommand, getRunCommand } from './get-package-manager.js'
import { manageEnvFiles } from './manage-env-files.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const localCopyOptions = {
  filter: (source: string) =>
    !['node_modules', '.next', '.turbo', '.output', '.git', '.env', '.env.local'].includes(
      path.basename(source),
    ),
}

async function createOrFindProjectDir(projectDir: string): Promise<void> {
  const pathExists = await fse.pathExists(projectDir)
  if (!pathExists) {
    await fse.mkdir(projectDir)
  }
}

async function installDeps(args: {
  cliArgs: CliArgs
  packageManager: PackageManager
  projectDir: string
}): Promise<boolean> {
  const { cliArgs, packageManager, projectDir } = args
  if (cliArgs['--no-deps']) {
    return true
  }
  const installCmd = getInstallCommand(packageManager)

  await ensurePnpmBuildApprovals({ packageManager, projectDir })

  try {
    await execa.command(installCmd, {
      cwd: path.resolve(projectDir),
    })
    return true
  } catch (err: unknown) {
    error(`Error installing dependencies${err instanceof Error ? `: ${err.message}` : ''}.`)
    return false
  }
}

type NextbaseGenerateResult = { error: string; ok: false } | { ok: true }

async function runNextbaseCommand(args: {
  command: string
  packageManager: PackageManager
  projectDir: string
}): Promise<NextbaseGenerateResult> {
  const { command, packageManager, projectDir } = args

  try {
    await execa.command(`${getRunCommand(packageManager)} ${command}`, {
      cwd: path.resolve(projectDir),
    })
    return { ok: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : String(err), ok: false }
  }
}

/** Non-fatal: on failure, warn with the command to run later. */
async function runNextbaseGenerate(args: {
  artifact: string
  command: string
  packageManager: PackageManager
  projectDir: string
  spinner: ReturnType<typeof p.spinner>
}): Promise<void> {
  const { artifact, command, packageManager, projectDir, spinner } = args

  spinner.start(`Generating ${artifact}...`)
  const result = await runNextbaseCommand({ command, packageManager, projectDir })
  const capitalized = artifact.charAt(0).toUpperCase() + artifact.slice(1)

  if (result.ok) {
    spinner.stop(`${capitalized} generated`)
    return
  }

  spinner.stop(`Could not generate ${artifact}`, 1)
  warning(`Run '${getRunCommand(packageManager)} ${command}' later. ${result.error}`)
}

async function runProjectCodegen(args: {
  packageManager: PackageManager
  projectDir: string
  spinner: ReturnType<typeof p.spinner>
}): Promise<void> {
  await runNextbaseGenerate({
    ...args,
    artifact: 'import map',
    command: 'generate:importmap',
  })
  await runNextbaseGenerate({
    ...args,
    artifact: 'types',
    command: 'generate:types',
  })
}

type TemplateOrExample =
  | {
      example: ProjectExample
    }
  | {
      template: ProjectTemplate
    }

export async function createProject(
  args: {
    cliArgs: CliArgs
    dbDetails?: DbDetails
    packageManager: PackageManager
    projectDir: string
    projectName: string
  } & TemplateOrExample,
): Promise<void> {
  const { cliArgs, dbDetails, packageManager, projectDir, projectName } = args

  if (cliArgs['--dry-run']) {
    debug(`Dry run: Creating project in ${chalk.green(projectDir)}`)
    return
  }

  await createOrFindProjectDir(projectDir)

  if (cliArgs['--local-example']) {
    // Copy example from local path. For development purposes.
    const localExample = path.resolve(dirname, '../../../../examples/', cliArgs['--local-example'])
    await fse.copy(localExample, projectDir, localCopyOptions)
  } else if (cliArgs['--local-template']) {
    // Copy template from local path. For development purposes.
    const localTemplate = path.resolve(
      dirname,
      '../../../../templates/',
      cliArgs['--local-template'],
    )
    await fse.copy(localTemplate, projectDir, localCopyOptions)
  } else if (
    !sourceRepository() &&
    !cliArgs['--branch'] &&
    (('template' in args && 'url' in args.template) || ('example' in args && 'url' in args.example))
  ) {
    const directory = 'template' in args ? 'templates' : 'examples'
    const name = 'template' in args ? args.template.name : args.example.name
    if (!/^[\w-]+$/.test(name)) throw new Error('Invalid starter name')
    await fse.copy(
      path.resolve(dirname, '../../../../', directory, name),
      projectDir,
      localCopyOptions,
    )
  } else if ('template' in args && 'url' in args.template) {
    const { template } = args
    if (cliArgs['--branch']) {
      template.url = `${template.url.split('#')?.[0]}#${cliArgs['--branch']}`
    }

    await downloadTemplate({
      debug: cliArgs['--debug'],
      projectDir,
      template,
    })
  } else if ('example' in args && 'url' in args.example) {
    const { example } = args
    if (cliArgs['--branch']) {
      example.url = `${example.url.split('#')?.[0]}#${cliArgs['--branch']}`
    }

    await downloadExample({
      debug: cliArgs['--debug'],
      example,
      projectDir,
    })
  }

  const versionOrTag = cliArgs['--nextbase-version'] ?? DEFAULT_NEXTBASE_VERSION_TAG

  const spinner = p.spinner()
  spinner.start(`Resolving CMS version (${versionOrTag})...`)

  const nextbaseVersion =
    !sourceRepository() && !cliArgs['--nextbase-version']
      ? 'workspace:*'
      : await resolvePackageVersion({
          packageName: 'nextbase',
          versionOrTag,
        })

  spinner.stop(`Using CMS version ${nextbaseVersion}`)

  await updatePackageJSON({ latestVersion: nextbaseVersion, projectDir, projectName })
  await updateWranglerConfig({ projectDir })

  if ('template' in args) {
    if (args.template.type === 'plugin') {
      spinner.message('Configuring Plugin...')
      configurePluginProject({ projectDirPath: projectDir, projectName })
    } else {
      spinner.message('Configuring the CMS...')
      await configureNextbaseConfig({
        // A template that pins its database, like the Cloudflare D1 ones, is already configured for it
        dbType: dbDetails?.type === args.template.dbType ? undefined : dbDetails?.type,
        projectDirOrConfigPath: { projectDir },
      })
    }
  }

  await manageEnvFiles({
    cliArgs,
    databaseType: dbDetails?.type,
    databaseUri: dbDetails?.dbUri,
    nextbaseSecret: generateSecret(),
    projectDir,
    template: 'template' in args ? args.template : undefined,
  })

  if (!cliArgs['--no-agent']) {
    for (const { content, fileName } of buildAgentConfigFiles()) {
      await fse.writeFile(path.resolve(projectDir, fileName), content)
    }
  }

  if (!cliArgs['--no-deps']) {
    info(`Using ${packageManager}.\n`)
    spinner.message('Installing dependencies...')
    const result = await installDeps({ cliArgs, packageManager, projectDir })
    if (result) {
      spinner.stop('Successfully installed the CMS and dependencies')

      await runProjectCodegen({ packageManager, projectDir, spinner })
    } else {
      spinner.stop('Error installing dependencies', 1)
    }
  } else {
    spinner.stop('Dependency installation skipped')
  }

  if (!cliArgs['--no-git']) {
    tryInitRepoAndCommit({ cwd: projectDir })
  }
}

/**
 * Reads the package.json file into an object and then does the following:
 * - Sets the `name` property to the provided `projectName`.
 * - Bumps the nextbase packages from workspace:* to the latest version.
 * - Writes the updated object back to the package.json file.
 */
export async function updatePackageJSON(args: {
  /**
   * The latest version of CMS to use in the package.json.
   */
  latestVersion: string
  projectDir: string
  /**
   * The name of the project to set in package.json.
   */
  projectName: string
}): Promise<void> {
  const { latestVersion, projectDir, projectName } = args
  const packageJsonPath = path.resolve(projectDir, 'package.json')
  try {
    const packageObj = await fse.readJson(packageJsonPath)
    packageObj.name = projectName

    updatePackageJSONDependencies({
      latestVersion,
      packageJson: packageObj,
    })

    await fse.writeJson(packageJsonPath, packageObj, { spaces: 2 })
  } catch (err: unknown) {
    warning(`Unable to update name in package.json. ${err instanceof Error ? err.message : ''}`)
  }
}

// R2 bucket names are 3 to 63 characters long. The templates' staging bucket adds `-staging`.
const R2_BUCKET_NAME_MIN_LENGTH = 3
const R2_BUCKET_NAME_MAX_LENGTH = 63 - '-staging'.length

/**
 * Returns a valid R2 bucket name for a project slug. The slug already has only lowercase letters,
 * digits and single hyphens, and starts and ends with a letter or digit, so only its length can
 * break R2's rules.
 */
function getR2BucketName({ name }: { name: string }): string {
  const bucketName = name.length < R2_BUCKET_NAME_MIN_LENGTH ? `${name}-media` : name

  return bucketName.slice(0, R2_BUCKET_NAME_MAX_LENGTH).replace(/-+$/, '')
}

/**
 * Names the Worker, D1 database and R2 bucket in a Cloudflare template's `wrangler.jsonc`, and the
 * README commands that create them, after the project, so apps created from the same template
 * don't share them in one Cloudflare account.
 */
async function updateWranglerConfig({ projectDir }: { projectDir: string }): Promise<void> {
  const name = slugify(path.basename(projectDir))

  if (!name || !(await fse.pathExists(path.resolve(projectDir, 'wrangler.jsonc')))) {
    return
  }

  const bucketName = getR2BucketName({ name })

  for (const fileName of ['wrangler.jsonc', 'README.md']) {
    const filePath = path.resolve(projectDir, fileName)

    if (await fse.pathExists(filePath)) {
      const content = await fse.readFile(filePath, 'utf-8')
      await fse.writeFile(
        filePath,
        content
          .replaceAll(/("bucket_name":\s*"|r2 bucket create\s+)my-app\b/g, `$1${bucketName}`)
          .replaceAll(/\bmy-app\b/g, name),
      )
    }
  }
}

/**
 * Recursively updates a JSON object to replace all instances of `workspace:` with the latest version pinned.
 *
 * Does not return and instead modifies the `packageJson` object in place.
 */
export function updatePackageJSONDependencies(args: {
  latestVersion: string
  packageJson: Record<string, unknown>
}): void {
  const { latestVersion, packageJson } = args

  const updatedDependencies = Object.entries(packageJson.dependencies || {}).reduce(
    (acc, [key, value]) => {
      if (typeof value === 'string' && value.startsWith('workspace:')) {
        acc[key] = `${latestVersion}`
      } else if ((nextbasePackageNames as readonly string[]).includes(key)) {
        acc[key] = `${latestVersion}`
      } else {
        acc[key] = value
      }
      return acc
    },
    {} as Record<string, string>,
  )
  packageJson.dependencies = updatedDependencies
}
