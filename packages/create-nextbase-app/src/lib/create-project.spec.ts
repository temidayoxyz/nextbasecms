import fs from 'fs'
import fse from 'fs-extra'
import globby from 'globby'
import * as os from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'path'
import { c } from 'tar'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vitest,
} from 'vitest'
import type { CliArgs, DbType, ProjectExample, ProjectTemplate } from '../types.js'

import { createProject, updatePackageJSONDependencies } from './create-project.js'
import { downloadExample } from './download-example.js'
import { downloadTemplate } from './download-template.js'
import { getValidTemplates } from './templates.js'

const templatesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../templates',
)

describe('createProject', () => {
  let projectDir: string

  beforeAll(() => {
    // eslint-disable-next-line no-console
    console.log = vitest.fn()
  })

  beforeEach(() => {
    const tempDirectory = fs.realpathSync(os.tmpdir())
    projectDir = `${tempDirectory}/${Math.random().toString(36).substring(7)}`
  })

  afterEach(() => {
    if (fse.existsSync(projectDir)) {
      fse.rmSync(projectDir, { recursive: true })
    }
  })

  it.each(['templates', 'examples'])(
    'extracts only the selected %s archive folder',
    async (kind) => {
      const dir = path.join(projectDir, 'output')
      const root = 'nextbase-main'
      const folder = path.join(projectDir, root, kind)
      fse.ensureDirSync(dir)
      fse.outputFileSync(path.join(folder, 'plugin', 'selected.txt'), 'selected')
      fse.outputFileSync(path.join(folder, 'other', 'ignored.txt'), 'ignored')
      const archive = path.join(projectDir, 'test.tar.gz')
      await c({ cwd: projectDir, file: archive, gzip: true }, [root])
      vitest.stubGlobal('fetch', async () => new Response(new Uint8Array(fs.readFileSync(archive))))
      onTestFinished(() => {
        vitest.unstubAllGlobals()
      })
      const source = { name: 'plugin', url: 'https://example.com/source#main' }
      if (kind === 'templates') {
        await downloadTemplate({
          projectDir: dir,
          template: { ...source, type: 'plugin', description: 'Test plugin' },
        })
      } else {
        await downloadExample({ projectDir: dir, example: source })
      }
      expect(fs.readdirSync(dir)).toEqual(['selected.txt'])
      expect(fs.readFileSync(path.join(dir, 'selected.txt'), 'utf8')).toBe('selected')
    },
  )

  describe('#createProject', () => {
    const args = {
      _: ['project-name'],
      '--db': 'mongodb',
      '--local-template': 'blank',
      '--no-deps': true,
    } as CliArgs
    const packageManager = 'yarn'

    it('creates plugin template', async () => {
      const projectName = 'plugin'
      const template: ProjectTemplate = {
        name: 'plugin',
        type: 'plugin',
        description: 'Template for creating a Nextbase plugin',
        url: 'https://example.invalid/nextbase/templates/plugin',
      }

      await createProject({
        cliArgs: { ...args, '--local-template': 'plugin' } as CliArgs,
        packageManager,
        projectDir,
        projectName,
        template,
      })

      const packageJsonPath = path.resolve(projectDir, 'package.json')
      const packageJson = fse.readJsonSync(packageJsonPath)

      // Check package name and description
      expect(packageJson.name).toStrictEqual(projectName)
    })

    it('updates project name in plugin template importMap file', async () => {
      const projectName = 'my-custom-plugin'
      const template: ProjectTemplate = {
        name: 'plugin',
        type: 'plugin',
        description: 'Template for creating a Nextbase plugin',
        url: 'https://example.invalid/nextbase/templates/plugin',
      }

      await createProject({
        cliArgs: { ...args, '--local-template': 'plugin' } as CliArgs,
        packageManager,
        projectDir,
        projectName,
        template,
      })

      const importMapPath = path.resolve(projectDir, './dev/app/(nextbase)/admin/importMap.js')
      const importMapFile = fse.readFileSync(importMapPath, 'utf-8')

      expect(importMapFile).not.toContain('plugin-package-name-placeholder')
      expect(importMapFile).toContain('my-custom-plugin')
    })

    it('creates example', async () => {
      const projectName = 'custom-server-example'
      const example: ProjectExample = {
        name: 'custom-server',
        url: 'https://example.invalid/nextbase/examples/custom-server#main',
      }

      await createProject({
        cliArgs: {
          ...args,
          '--local-template': undefined,
          '--local-example': 'custom-server',
        } as CliArgs,
        packageManager,
        projectDir,
        projectName,
        example,
      })

      const packageJsonPath = path.resolve(projectDir, 'package.json')
      const packageJson = fse.readJsonSync(packageJsonPath)

      // Check package name and description
      expect(packageJson.name).toStrictEqual(projectName)
    }, 90_000)

    describe('creates project from template', () => {
      const templates = getValidTemplates()

      it.each([
        ['blank', 'mongodb'],
        ['blank', 'postgres'],
        ['blank-tanstack', 'mongodb'],
        ['blank-tanstack', 'postgres'],

        // TODO: Re-enable these once 3.0 is stable and templates updated
        // ['website', 'mongodb'],
        // ['website', 'postgres'],
        // ['ecommerce', 'mongodb'],
        // ['ecommerce', 'postgres'],
      ])('update config and deps: %s, %s', async (templateName, db) => {
        const projectName = 'starter-project'

        const template = templates.find((t) => t.name === templateName)

        expect(template).toBeDefined()

        const cliArgs = {
          ...args,
          '--db': db,
          '--local-template': templateName,
        } as CliArgs

        await createProject({
          cliArgs,
          dbDetails: {
            type: db as DbType,
            dbUri: `${db}://localhost:27017/create-project-test`,
          },
          packageManager,
          projectDir,
          projectName,
          template: template as ProjectTemplate,
        })

        const packageJsonPath = path.resolve(projectDir, 'package.json')
        const packageJson = fse.readJsonSync(packageJsonPath)

        // Verify git was initialized
        expect(fse.existsSync(path.resolve(projectDir, '.git'))).toBe(true)

        // Should only have one db adapter
        expect(
          Object.keys(packageJson.dependencies).filter((n) => n.startsWith('@nextbasecms/db-')),
        ).toHaveLength(1)

        const nextbaseConfigPath = (
          await globby('**/nextbase.config.ts', {
            absolute: true,
            cwd: projectDir,
          })
        )?.[0]

        const content = fse.readFileSync(nextbaseConfigPath, 'utf-8')

        // Check nextbase.config.ts doesn't have placeholder comments
        expect(content).not.toContain('// database-adapter-import')
        expect(content).not.toContain('// database-adapter-config-start')
        expect(content).not.toContain('// database-adapter-config-end')

        // Verify correct adapter import and usage based on db type
        if (db === 'mongodb') {
          expect(content).toContain("import { mongooseAdapter } from '@nextbasecms/db-mongodb'")
          expect(content).toContain('mongooseAdapter')
        } else if (db === 'postgres') {
          expect(content).toContain("import { postgresAdapter } from '@nextbasecms/db-postgres'")
          expect(content).toContain('postgresAdapter')
        }
      })

      it.each(['with-cloudflare-d1', 'with-cloudflare-d1-tanstack'])(
        'keeps the database config of %s and names its Cloudflare resources after the project',
        async (templateName) => {
          const template = templates.find((t) => t.name === templateName)

          expect(template?.dbType).toBe('d1-sqlite')

          await createProject({
            cliArgs: { ...args, '--db': undefined, '--local-template': templateName } as CliArgs,
            dbDetails: { type: 'd1-sqlite' },
            packageManager,
            projectDir,
            projectName: 'cloudflare-project',
            template: template as ProjectTemplate,
          })

          const configPath = path.join('src', 'nextbase.config.ts')

          expect(fse.readFileSync(path.resolve(projectDir, configPath), 'utf-8')).toBe(
            fse.readFileSync(path.resolve(templatesDir, templateName, configPath), 'utf-8'),
          )

          const wranglerConfig = fse.readFileSync(
            path.resolve(projectDir, 'wrangler.jsonc'),
            'utf-8',
          )

          expect(wranglerConfig).not.toContain('my-app')
          expect(wranglerConfig).toContain(`"name": "${path.basename(projectDir)}"`)
        },
        90_000,
      )

      it.each(
        ['with-cloudflare-d1', 'with-cloudflare-d1-tanstack'].flatMap((templateName) => [
          [templateName, 'short', 'db'],
          [templateName, 'long', `${'a'.repeat(54)}-bc`],
        ]),
      )(
        'gives %s a valid R2 bucket name when the project name is too %s for one',
        async (templateName, _, projectName) => {
          const parentDir = projectDir
          fse.mkdirSync(parentDir)
          onTestFinished(() => fse.rmSync(parentDir, { force: true, recursive: true }))
          projectDir = path.join(parentDir, projectName)

          const template = templates.find((t) => t.name === templateName)

          await createProject({
            cliArgs: { ...args, '--db': undefined, '--local-template': templateName } as CliArgs,
            dbDetails: { type: 'd1-sqlite' },
            packageManager,
            projectDir,
            projectName,
            template: template as ProjectTemplate,
          })

          const wranglerConfig = fse.readFileSync(
            path.resolve(projectDir, 'wrangler.jsonc'),
            'utf-8',
          )
          const readmePath = path.resolve(projectDir, 'README.md')
          const readme = fse.existsSync(readmePath) ? fse.readFileSync(readmePath, 'utf-8') : ''

          // Includes the commented-out staging bucket, but not `<BUCKET_NAME>` placeholders for the user
          const bucketNames = [
            ...`${wranglerConfig}\n${readme}`.matchAll(
              /(?:"bucket_name":\s*"|r2 bucket create\s+)([^\s"`<]+)/g,
            ),
          ].map(([, bucketName]) => bucketName)

          expect(bucketNames.length).toBeGreaterThan(0)

          for (const bucketName of bucketNames) {
            // https://developers.cloudflare.com/r2/api/error-codes/#bucket-errors
            expect(bucketName).toMatch(/^[a-z\d][a-z\d-]{1,61}[a-z\d]$/)
          }

          // The Worker keeps the project's name
          expect(wranglerConfig).toContain(`"name": "${projectName}"`)
        },
        90_000,
      )
    })

    describe('updates package.json', () => {
      it('updates package name and bumps workspace versions', async () => {
        const latestVersion = '3.0.0'
        const initialJSON = {
          name: 'test-project',
          version: '1.0.0',
          dependencies: {
            '@nextbasecms/db-mongodb': 'workspace:*',
            nextbase: 'workspace:*',
            '@nextbasecms/ui': 'workspace:*',
          },
        }

        const correctlyModifiedJSON = {
          name: 'test-project',
          version: '1.0.0',
          dependencies: {
            '@nextbasecms/db-mongodb': `${latestVersion}`,
            nextbase: `${latestVersion}`,
            '@nextbasecms/ui': `${latestVersion}`,
          },
        }

        updatePackageJSONDependencies({
          latestVersion,
          packageJson: initialJSON,
        })

        expect(initialJSON).toEqual(correctlyModifiedJSON)
      })
    })
  })
})
