import fse from 'fs-extra'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { NextAppDetails, TanStackAppDetails } from '../types.js'

import { resolveImportMapFilePath } from '../../../nextbase/src/cli/commands/generateImportMap/utilities/resolveImportMapFilePath.js'
import {
  updateNextbaseInNextProject,
  updateNextbaseInTanStackProject,
  updateNextbasePackages,
} from './update-nextbase-in-project.js'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const mocks = vi.hoisted(() => ({
  getPackageManager: vi.fn(),
  execa: vi.fn(),
  fetchRegistry: vi.fn(),
}))

vi.mock('../upgrade-shared/index.js', async (importOriginal) => ({
  ...(await importOriginal()),
  createRegistryClient: () => mocks.fetchRegistry,
}))

vi.mock('./get-package-manager.js', () => ({
  getPackageManager: mocks.getPackageManager,
}))

vi.mock('execa', () => ({ default: mocks.execa }))

describe('CMS project updates', () => {
  let projectDir: string
  let templateRoot: string

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('JEST_WORKER_ID', '1')
    projectDir = fse.mkdtempSync(path.join(os.tmpdir(), 'cpa-update-project-'))
    templateRoot = fse.mkdtempSync(path.join(os.tmpdir(), 'cpa-update-template-'))
    mocks.getPackageManager.mockResolvedValue('pnpm')
    mocks.fetchRegistry.mockResolvedValue({
      'dist-tags': { latest: '4.2.0', beta: '4.2.0' },
      versions: { '3.0.0': {}, '4.0.0': {}, '4.1.0': {}, '4.2.0': {} },
    })
    mocks.execa.mockImplementation(async (_command, _args, { cwd }) => {
      const data = fse.readJsonSync(path.join(cwd, 'package.json'))

      for (const [name, version] of Object.entries({
        ...data.dependencies,
        ...data.devDependencies,
      })) {
        if (name === 'nextbase' || name.startsWith('@nextbasecms/')) {
          fse.outputJsonSync(path.join(cwd, 'node_modules', name, 'package.json'), { version })
        }
      }
      return { exitCode: 0 }
    })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    fse.removeSync(projectDir)
    fse.removeSync(templateRoot)
  })

  it('should skip config analysis when CMS is already up to date', async () => {
    fse.writeJsonSync(path.join(projectDir, 'package.json'), {
      dependencies: { nextbase: '4.2.0', '@nextbasecms/ui': '4.2.0' },
    })
    for (const name of ['nextbase', '@nextbasecms/ui']) {
      fse.outputJsonSync(path.join(projectDir, 'node_modules', name, 'package.json'), {
        version: '4.2.0',
      })
    }
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: process.env.ADMIN_ROUTE } })",
    )

    const result = await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'src/app' }),
    })

    expect(result).toEqual({ message: 'CMS v4.2.0 is already up to date.', success: true })
    expect(mocks.execa).not.toHaveBeenCalled()
    expect(fse.existsSync(path.join(projectDir, 'src/app'))).toBe(false)
  })

  it('should update core dependencies within their CMS major without a Next config', async () => {
    fse.writeJsonSync(path.join(projectDir, 'package.json'), {
      dependencies: {
        '@nextbasecms/db-mongodb': '^4.0.0',
        '@nextbasecms/richtext-lexical': '^4.0.0',
        nextbase: '^4.0.0',
        react: '^19.0.0',
      },
    })

    const result = await updateNextbasePackages({ projectDir, versionOrTag: 'beta' })

    expect(result).toEqual({ message: 'CMS updated successfully.', success: true })
    expect(mocks.fetchRegistry).toHaveBeenCalledWith('nextbase')
    expect(mocks.execa).toHaveBeenCalledWith(
      'pnpm',
      ['install'],
      expect.objectContaining({ cwd: projectDir, reject: false }),
    )
    expect(fse.readJsonSync(path.join(projectDir, 'package.json')).dependencies).toEqual({
      '@nextbasecms/db-mongodb': '4.2.0',
      '@nextbasecms/richtext-lexical': '4.2.0',
      nextbase: '4.2.0',
      react: '^19.0.0',
    })
  })

  it('should update a stale CMS package when nextbase is already at the target version', async () => {
    fse.writeJsonSync(path.join(projectDir, 'package.json'), {
      dependencies: {
        '@nextbasecms/ui': '4.1.0',
        nextbase: '4.2.0',
      },
    })

    const result = await updateNextbasePackages({ projectDir, versionOrTag: 'beta' })

    expect(result).toEqual({ message: 'CMS updated successfully.', success: true })
    expect(mocks.execa).toHaveBeenCalledOnce()
    expect(fse.readJsonSync(path.join(projectDir, 'package.json')).dependencies).toEqual({
      '@nextbasecms/ui': '4.2.0',
      nextbase: '4.2.0',
    })
  })

  it('should update CMS packages installed as development dependencies', async () => {
    fse.writeJsonSync(path.join(projectDir, 'package.json'), {
      dependencies: {
        '@nextbasecms/ui': '4.1.0',
        nextbase: '4.1.0',
      },
      devDependencies: {
        '@nextbasecms/graphql': '4.1.0',
        vitest: '^4.0.0',
      },
    })

    const result = await updateNextbasePackages({ projectDir, versionOrTag: 'beta' })

    expect(result).toEqual({ message: 'CMS updated successfully.', success: true })
    expect(mocks.execa).toHaveBeenCalledOnce()
    expect(fse.readJsonSync(path.join(projectDir, 'package.json'))).toEqual({
      dependencies: { '@nextbasecms/ui': '4.2.0', nextbase: '4.2.0' },
      devDependencies: { '@nextbasecms/graphql': '4.2.0', vitest: '^4.0.0' },
    })
  })

  it('should refresh Next CMS routes without overwriting custom CSS', async () => {
    writeProjectPackage(projectDir)
    const nextConfigPath = path.join(projectDir, 'next.config.ts')
    const nextbaseDir = path.join(projectDir, 'src/app/(nextbase)')
    const importMapPath = path.join(nextbaseDir, 'admin/importMap.js')
    const customCssPath = path.join(nextbaseDir, 'custom.css')
    const sourceImportMapPath = path.resolve(
      dirname,
      '../../../../templates/blank/src/app/(nextbase)/admin/importMap.js',
    )
    fse.outputFileSync(importMapPath, 'stale import map\n')
    fse.outputFileSync(customCssPath, '.custom { color: rebeccapurple; }\n')

    const appDetails: NextAppDetails = {
      hasTopLevelLayout: false,
      isNextbaseInstalled: true,
      isSrcDir: true,
      isSupportedNextVersion: true,
      nextConfigPath,
      nextVersion: '16.4.0',
    }

    const result = await updateNextbaseInNextProject({ appDetails, versionOrTag: 'beta' })

    expect(result).toEqual({ message: 'CMS updated successfully.', success: true })
    expect(fse.readFileSync(importMapPath, 'utf8')).toBe(
      fse.readFileSync(sourceImportMapPath, 'utf8'),
    )
    expect(fse.readFileSync(customCssPath, 'utf8')).toBe('.custom { color: rebeccapurple; }\n')
  })

  it.each([
    { appDir: 'app', adminRoute: '/cms' },
    { appDir: 'app', adminRoute: '/admin/content' },
    { appDir: 'app', adminRoute: '/' },
    { appDir: 'src/app', adminRoute: '/cms' },
    { appDir: 'src/app', adminRoute: '/admin/content' },
    { appDir: 'src/app', adminRoute: '/' },
  ])('should upgrade $adminRoute from config in $appDir', async ({ appDir, adminRoute }) => {
    writeProjectPackage(projectDir)
    const nextbaseDir = path.join(projectDir, appDir, '(nextbase)')
    const adminDir = path.join(nextbaseDir, adminRoute.slice(1))
    const sourceDir = path.resolve(dirname, '../../../../templates/blank/src/app/(nextbase)')
    const pagePath = path.join(adminDir, '[[...segments]]/page.tsx')
    const importMapPath = path.join(adminDir, 'importMap.js')

    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      `
      import { buildConfig } from 'nextbase'
      throw new Error('Config must not be executed')
      export default buildConfig({ routes: { admin: ${JSON.stringify(adminRoute)} } })
    `,
    )
    fse.outputFileSync(pagePath, 'stale page')
    fse.outputFileSync(importMapPath, 'stale import map')
    fse.outputFileSync(path.join(nextbaseDir, 'custom.css'), '.custom { color: red; }')

    const result = await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir }),
      versionOrTag: 'beta',
    })

    expect(result.success).toBe(true)
    expect(await resolveImportMapFilePath({ adminRoute, rootDir: projectDir })).toBe(importMapPath)
    expect(fse.readFileSync(pagePath, 'utf8')).toBe(
      fse.readFileSync(path.join(sourceDir, 'admin/[[...segments]]/page.tsx'), 'utf8'),
    )
    expect(fse.readFileSync(importMapPath, 'utf8')).toBe(
      fse.readFileSync(path.join(sourceDir, 'admin/importMap.js'), 'utf8'),
    )
    expect(fse.readFileSync(path.join(nextbaseDir, 'custom.css'), 'utf8')).toBe(
      '.custom { color: red; }',
    )
    expect(fse.existsSync(path.join(nextbaseDir, 'admin/[[...segments]]'))).toBe(false)
    const layout = fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')
    const relativeMap = adminRoute === '/' ? './importMap.js' : `.${adminRoute}/importMap.js`
    expect(layout).toContain(`from '${relativeMap}'`)
    expect(fse.readFileSync(path.join(nextbaseDir, 'api/[...slug]/route.ts'), 'utf8')).toBe(
      fse.readFileSync(path.join(sourceDir, 'api/[...slug]/route.ts'), 'utf8'),
    )
  })

  it.each(['src/nextbase.config.ts', 'cms/config.ts'])(
    'should resolve the admin route from the @nextbase-config alias to %s',
    async (configPath) => {
      writeProjectPackage(projectDir)
      fse.outputJsonSync(path.join(projectDir, 'tsconfig.json'), {
        compilerOptions: { baseUrl: '.', paths: { '@nextbase-config': [`./${configPath}`] } },
      })
      fse.outputFileSync(
        path.join(projectDir, configPath),
        "import { buildConfig as configure } from 'nextbase'; export default configure({ routes: { admin: '/cms' } })",
      )

      await updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir: 'src/app' }),
        versionOrTag: 'beta',
      })

      expect(
        fse.existsSync(path.join(projectDir, 'src/app/(nextbase)/cms/[[...segments]]/page.tsx')),
      ).toBe(true)
      expect(fse.existsSync(path.join(projectDir, 'src/app/(nextbase)/admin'))).toBe(false)
    },
  )

  it.each([false, true])(
    'should resolve an inherited alias from its declaring tsconfig (child config: %s)',
    async (hasChildConfig) => {
      const childDir = path.join(projectDir, 'site')
      fse.ensureDirSync(childDir)
      writeProjectPackage(childDir)
      fse.outputJsonSync(path.join(projectDir, 'tsconfig.base.json'), {
        compilerOptions: { paths: { '@nextbase-config': ['./nextbase.config.ts'] } },
      })
      fse.outputJsonSync(path.join(childDir, 'tsconfig.json'), { extends: '../tsconfig.base.json' })
      fse.outputFileSync(
        path.join(projectDir, 'nextbase.config.ts'),
        "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' } })",
      )
      if (hasChildConfig) {
        fse.outputFileSync(
          path.join(childDir, 'nextbase.config.ts'),
          "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/wrong' } })",
        )
      }

      await updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir: childDir, appDir: 'app' }),
        versionOrTag: 'beta',
      })

      const nextbaseDir = path.join(childDir, 'app/(nextbase)')
      expect(fse.existsSync(path.join(nextbaseDir, 'cms/[[...segments]]/page.tsx'))).toBe(true)
      expect(fse.existsSync(path.join(nextbaseDir, 'wrong'))).toBe(false)
      expect(fse.existsSync(path.join(nextbaseDir, 'admin'))).toBe(false)
      expect(fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')).toContain(
        "from './cms/importMap.js'",
      )
    },
  )

  it.each([
    { appDir: 'app', adminRoute: '/_cms', adminFolder: '%5Fcms' },
    { appDir: 'src/app', adminRoute: '/cms/_content', adminFolder: 'cms/%5Fcontent' },
    { appDir: 'app', adminRoute: '/__cms/_content', adminFolder: '%5F_cms/%5Fcontent' },
  ])(
    'should refresh the routable folder for $adminRoute',
    async ({ appDir, adminRoute, adminFolder }) => {
      writeProjectPackage(projectDir)
      const nextbaseDir = path.join(projectDir, appDir, '(nextbase)')
      const adminDir = path.join(nextbaseDir, adminFolder)
      const sourceDir = path.resolve(dirname, '../../../../templates/blank/src/app/(nextbase)')
      const pagePath = path.join(adminDir, '[[...segments]]/page.tsx')
      fse.outputFileSync(
        path.join(projectDir, 'nextbase.config.ts'),
        `import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: ${JSON.stringify(adminRoute)} } })`,
      )
      fse.outputFileSync(pagePath, 'stale reachable wrapper')
      fse.outputFileSync(path.join(adminDir, 'importMap.js'), 'stale import map')

      await updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir }),
        versionOrTag: 'beta',
      })

      expect(fse.readFileSync(pagePath, 'utf8')).toBe(
        fse.readFileSync(path.join(sourceDir, 'admin/[[...segments]]/page.tsx'), 'utf8'),
      )
      expect(fse.readFileSync(path.join(adminDir, 'importMap.js'), 'utf8')).toBe(
        fse.readFileSync(path.join(sourceDir, 'admin/importMap.js'), 'utf8'),
      )
      expect(fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')).toContain(
        `from './${adminFolder}/importMap.js'`,
      )
      expect(await resolveImportMapFilePath({ adminRoute, rootDir: projectDir })).toBe(
        path.join(adminDir, 'importMap.js'),
      )
      expect(fse.existsSync(path.join(nextbaseDir, adminRoute.slice(1)))).toBe(false)
      expect(fse.existsSync(path.join(nextbaseDir, 'admin'))).toBe(false)
    },
  )

  it.each([
    "{ routes: { admin: '/first', 'admin': '/second' } }",
    "{ routes: { admin: '/first' }, 'routes': { admin: '/second' } }",
  ])('should reject duplicate route properties before updating: %s', async (config) => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.js'),
      `import { buildConfig } from 'nextbase'; export default buildConfig(${config})`,
    )

    await expect(
      updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir: 'app' }),
        versionOrTag: 'beta',
      }),
    ).rejects.toThrow(/routes.admin.*duplicate/)

    expect(mocks.execa).not.toHaveBeenCalled()
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)'))).toBe(false)
  })

  it.each([
    "{ 'routes': { admin: '/cms' } }",
    "{ routes: { 'admin': '/cms' } }",
    '{ "routes": { "admin": "/cms" } }',
  ])('should honor quoted literal property names: %s', async (config) => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      `import { buildConfig } from 'nextbase'; export default buildConfig(${config})`,
    )

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'app' }),
      versionOrTag: 'beta',
    })

    expect(
      fse.existsSync(path.join(projectDir, 'app/(nextbase)/cms/[[...segments]]/page.tsx')),
    ).toBe(true)
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)/admin'))).toBe(false)
    expect(fse.readFileSync(path.join(projectDir, 'app/(nextbase)/layout.tsx'), 'utf8')).toContain(
      "from './cms/importMap.js'",
    )
  })

  it.each(['ts', 'js'])(
    'should resolve an extensionless alias to nextbase.config.%s',
    async (extension) => {
      writeProjectPackage(projectDir)
      fse.outputJsonSync(path.join(projectDir, 'tsconfig.json'), {
        compilerOptions: { baseUrl: '.', paths: { '@nextbase-config': ['./cms/nextbase.config'] } },
      })
      fse.outputFileSync(
        path.join(projectDir, `cms/nextbase.config.${extension}`),
        "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' } })",
      )

      await updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir: 'app' }),
        versionOrTag: 'beta',
      })

      expect(
        fse.existsSync(path.join(projectDir, 'app/(nextbase)/cms/[[...segments]]/page.tsx')),
      ).toBe(true)
      expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)/admin'))).toBe(false)
    },
  )

  it('should retain an explicit existing JS config path when a TS sibling exists', async () => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/wrong' } })",
    )
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.js'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' } })",
    )
    vi.stubEnv('NEXTBASE_CONFIG_PATH', path.join(projectDir, 'nextbase.config.js'))

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'app' }),
      versionOrTag: 'beta',
    })

    expect(
      fse.existsSync(path.join(projectDir, 'app/(nextbase)/cms/[[...segments]]/page.tsx')),
    ).toBe(true)
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)/wrong'))).toBe(false)
  })

  it.each([
    "export default buildConfig({ routes: { admin: '/before' } }).then(config => ({ ...config, routes: { admin: '/live' } }))",
    "function unused() { return buildConfig({ routes: { admin: '/unused' } }) }; export default externalConfig",
    "let config = buildConfig({ routes: { admin: '/before' } }); config = externalConfig; export default config",
  ])('should reject a buildConfig call that is not exported unchanged: %s', async (body) => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      `import { buildConfig } from 'nextbase'; ${body}`,
    )

    await expect(
      updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir: 'app' }),
        versionOrTag: 'beta',
      }),
    ).rejects.toThrow('routes.admin')

    expect(mocks.execa).not.toHaveBeenCalled()
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)'))).toBe(false)
  })

  it('should accept an unchanged buildConfig result exported through a const', async () => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; const config = buildConfig({ routes: { admin: '/cms' } }); export default config",
    )

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'app' }),
      versionOrTag: 'beta',
    })

    expect(
      fse.existsSync(path.join(projectDir, 'app/(nextbase)/cms/[[...segments]]/page.tsx')),
    ).toBe(true)
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)/admin'))).toBe(false)
  })

  it.each([
    "process.env.ADMIN_ROUTE || '/cms'",
    "process.env.ADMIN_ROUTE as '/cms'",
    "'/../outside'",
    "'/cms/(private)'",
    JSON.stringify('/..' + String.fromCharCode(92) + 'outside'),
  ])('should reject an unresolved or unsafe admin route before updating: %s', async (admin) => {
    writeProjectPackage(projectDir)
    const nextbaseDir = path.join(projectDir, 'app/(nextbase)')
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      `import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: ${admin} } })`,
    )
    fse.outputFileSync(path.join(nextbaseDir, 'layout.tsx'), 'existing layout')

    await expect(
      updateNextbaseInNextProject({
        appDetails: nextDetails({ projectDir, appDir: 'app' }),
        versionOrTag: 'beta',
      }),
    ).rejects.toThrow('routes.admin')

    expect(mocks.execa).not.toHaveBeenCalled()
    expect(fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')).toBe('existing layout')
    expect(fse.existsSync(path.join(nextbaseDir, 'admin'))).toBe(false)
  })

  it.each(["{ routes: { ['admin']: '/cms' } }", "{ ['routes']: { admin: '/cms' } }"])(
    'should reject computed config keys instead of defaulting to /admin: %s',
    async (config) => {
      writeProjectPackage(projectDir)
      fse.outputFileSync(
        path.join(projectDir, 'nextbase.config.ts'),
        `import { buildConfig } from 'nextbase'; export default buildConfig(${config})`,
      )

      await expect(
        updateNextbaseInNextProject({
          appDetails: nextDetails({ projectDir, appDir: 'app' }),
          versionOrTag: 'beta',
        }),
      ).rejects.toThrow('routes.admin')

      expect(mocks.execa).not.toHaveBeenCalled()
      expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)'))).toBe(false)
    },
  )

  it('should discover the admin route in the configured TypeScript rootDir', async () => {
    writeProjectPackage(projectDir)
    fse.outputJsonSync(path.join(projectDir, 'tsconfig.json'), {
      compilerOptions: { rootDir: 'src/app' },
    })
    fse.outputFileSync(
      path.join(projectDir, 'src/app/nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' } })",
    )

    await updateNextbaseInNextProject({ appDetails: nextDetails({ projectDir, appDir: 'app' }) })

    expect(
      fse.existsSync(path.join(projectDir, 'app/(nextbase)/cms/[[...segments]]/page.tsx')),
    ).toBe(true)
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)/admin'))).toBe(false)
  })

  it('should reject custom import-map files before installation or wrapper changes', async () => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' }, admin: { importMap: { importMapFile: './custom/importMap.js' } } })",
    )

    await expect(
      updateNextbaseInNextProject({ appDetails: nextDetails({ projectDir, appDir: 'app' }) }),
    ).rejects.toThrow('admin.importMap.importMapFile')

    expect(mocks.execa).not.toHaveBeenCalled()
    expect(fse.existsSync(path.join(projectDir, 'app/(nextbase)'))).toBe(false)
  })

  it('should refresh /admin when the alias points to a config without routes', async () => {
    writeProjectPackage(projectDir)
    fse.outputJsonSync(path.join(projectDir, 'tsconfig.json'), {
      compilerOptions: { baseUrl: '.', paths: { '@nextbase-config': ['./cms/nextbase.config.ts'] } },
    })
    fse.outputFileSync(
      path.join(projectDir, 'cms/nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({})",
    )
    // The decoy catches fallback discovery that ignores the alias.
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/wrong' } })",
    )

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'src/app' }),
      versionOrTag: 'beta',
    })

    const nextbaseDir = path.join(projectDir, 'src/app/(nextbase)')

    expect(fse.existsSync(path.join(nextbaseDir, 'admin/[[...segments]]/page.tsx'))).toBe(true)
    expect(fse.existsSync(path.join(nextbaseDir, 'wrong'))).toBe(false)
    expect(fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')).toContain(
      "from './admin/importMap.js'",
    )
  })

  it('should retain the default route when the config does not customize it', async () => {
    writeProjectPackage(projectDir)
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({})",
    )

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'app' }),
      versionOrTag: 'beta',
    })

    expect(
      fse.existsSync(path.join(projectDir, 'app/(nextbase)/admin/[[...segments]]/page.tsx')),
    ).toBe(true)
    expect(fse.readFileSync(path.join(projectDir, 'app/(nextbase)/layout.tsx'), 'utf8')).toContain(
      "from './admin/importMap.js'",
    )
  })

  it('should retain the existing stylesheet migration and preserve custom.css when both files exist', async () => {
    writeProjectPackage(projectDir)
    const nextbaseDir = path.join(projectDir, 'app/(nextbase)')
    fse.outputFileSync(
      path.join(projectDir, 'nextbase.config.ts'),
      "import { buildConfig } from 'nextbase'; export default buildConfig({ routes: { admin: '/cms' } })",
    )
    fse.outputFileSync(path.join(nextbaseDir, 'custom.scss'), '.legacy { color: red; }')
    fse.outputFileSync(path.join(nextbaseDir, 'custom.css'), '.current { color: blue; }')

    await updateNextbaseInNextProject({
      appDetails: nextDetails({ projectDir, appDir: 'app' }),
      versionOrTag: 'beta',
    })

    expect(fse.readFileSync(path.join(nextbaseDir, 'custom.css'), 'utf8')).toBe(
      '.current { color: blue; }',
    )
    expect(fse.readFileSync(path.join(nextbaseDir, 'custom.scss'), 'utf8')).toBe(
      '.legacy { color: red; }',
    )
    expect(fse.readFileSync(path.join(nextbaseDir, 'layout.tsx'), 'utf8')).toContain(
      "import './custom.css'",
    )
  })

  it('should refresh Nextbase-owned TanStack files without overwriting custom styles', async () => {
    writeProjectPackage(projectDir)
    writeFiles({
      files: {
        'routes/_nextbase.tsx': 'fresh nextbase layout\n',
        'routes/_nextbase/admin.$.tsx': 'fresh admin splat\n',
        'routes/_nextbase/admin.index.tsx': 'fresh admin index\n',
        'routes/_nextbase/api.$.ts': 'fresh API route\n',
        'routes/_nextbase/custom.css': '',
        'routes/_nextbase/importMap.js': 'fresh import map\n',
        'routes/_nextbase/server.functions.ts': 'fresh server functions\n',
        'src/nextbase.config.ts': 'template CMS config\n',
      },
      root: templateRoot,
    })
    writeFiles({
      files: {
        'src/router.tsx': 'custom router\n',
        'src/routes/__root.tsx': 'custom root route\n',
        'src/routes/_frontend.tsx': 'custom frontend layout\n',
        'src/routes/_frontend/index.tsx': 'custom frontend route\n',
        'src/routes/_nextbase.tsx': 'stale nextbase layout\n',
        'src/routes/_nextbase/admin.$.tsx': 'stale admin splat\n',
        'src/routes/_nextbase/admin.index.tsx': 'stale admin index\n',
        'src/routes/_nextbase/api.$.ts': 'stale API route\n',
        'src/routes/_nextbase/custom.css': 'custom CMS CSS\n',
        'src/routes/_nextbase/importMap.js': 'stale import map\n',
        'src/routes/_nextbase/server.functions.ts': 'stale server functions\n',
        'src/styles.css': 'custom frontend CSS\n',
        'vite.config.ts': 'custom Vite config\n',
      },
      root: projectDir,
    })

    const appDetails: TanStackAppDetails = {
      isNextbaseInstalled: true,
      kind: 'start',
      projectDir,
      rootRoutePath: path.join(projectDir, 'src/routes/__root.tsx'),
      routerPath: path.join(projectDir, 'src/router.tsx'),
      routesDir: path.join(projectDir, 'src/routes'),
      sourceDir: path.join(projectDir, 'src'),
      viteConfigPath: path.join(projectDir, 'vite.config.ts'),
    }

    const preservedFiles = [
      appDetails.viteConfigPath,
      appDetails.routerPath,
      appDetails.rootRoutePath,
      path.join(appDetails.routesDir, '_frontend.tsx'),
      path.join(appDetails.routesDir, '_frontend/index.tsx'),
      path.join(appDetails.routesDir, '_nextbase/custom.css'),
      path.join(appDetails.sourceDir, 'styles.css'),
    ]
    const before = new Map(
      preservedFiles.map((filePath) => [filePath, fse.readFileSync(filePath, 'utf8')]),
    )

    const result = await updateNextbaseInTanStackProject({
      appDetails,
      templateRoot,
      versionOrTag: 'beta',
    })

    expect(result).toEqual({ message: 'CMS updated successfully.', success: true })
    expect(fse.readFileSync(path.join(appDetails.routesDir, '_nextbase.tsx'), 'utf8')).toBe(
      'fresh nextbase layout\n',
    )
    expect(
      fse.readFileSync(path.join(appDetails.routesDir, '_nextbase/server.functions.ts'), 'utf8'),
    ).toBe('fresh server functions\n')
    for (const [filePath, content] of before) {
      expect(fse.readFileSync(filePath, 'utf8')).toBe(content)
    }
  })

  it('should refresh TanStack routes from the source template by default', async () => {
    writeProjectPackage(projectDir)
    const nextbaseLayoutPath = path.join(projectDir, 'src/routes/_nextbase.tsx')
    const sourceNextbaseLayoutPath = path.resolve(
      dirname,
      '../../../../templates/blank-tanstack/src/app/_nextbase.tsx',
    )
    const sourceCustomStylesPath = path.resolve(
      dirname,
      '../../../../templates/blank-tanstack/src/app/_nextbase/custom.css',
    )
    fse.outputFileSync(nextbaseLayoutPath, 'stale nextbase layout\n')

    const appDetails: TanStackAppDetails = {
      isNextbaseInstalled: true,
      kind: 'start',
      projectDir,
      rootRoutePath: path.join(projectDir, 'src/routes/__root.tsx'),
      routerPath: path.join(projectDir, 'src/router.tsx'),
      routesDir: path.join(projectDir, 'src/routes'),
      sourceDir: path.join(projectDir, 'src'),
      viteConfigPath: path.join(projectDir, 'vite.config.ts'),
    }

    await updateNextbaseInTanStackProject({ appDetails, versionOrTag: 'beta' })

    expect(fse.readFileSync(nextbaseLayoutPath, 'utf8')).toBe(
      fse.readFileSync(sourceNextbaseLayoutPath, 'utf8'),
    )
    expect(fse.readFileSync(path.join(appDetails.routesDir, '_nextbase/custom.css'), 'utf8')).toBe(
      fse.readFileSync(sourceCustomStylesPath, 'utf8'),
    )
    expect(fse.pathExistsSync(path.join(appDetails.sourceDir, 'nextbase.css'))).toBe(false)
  })
})

/** Create nested template fixtures used by the project updater tests. */
function writeFiles({ files, root }: { files: Record<string, string>; root: string }): void {
  for (const [relativePath, content] of Object.entries(files)) {
    fse.outputFileSync(path.join(root, relativePath), content)
  }
}

function writeProjectPackage(projectDir: string): void {
  fse.writeJsonSync(path.join(projectDir, 'package.json'), {
    dependencies: {
      '@nextbasecms/ui': '^4.0.0',
      nextbase: '^4.0.0',
    },
  })
}

function nextDetails({
  appDir,
  projectDir,
}: {
  appDir: string
  projectDir: string
}): NextAppDetails {
  return {
    hasTopLevelLayout: false,
    isNextbaseInstalled: true,
    isSrcDir: appDir === 'src/app',
    isSupportedNextVersion: true,
    nextConfigPath: path.join(projectDir, 'next.config.ts'),
    nextVersion: '16.4.0',
  }
}
