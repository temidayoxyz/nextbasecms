import type { CLICommands, Config } from './types.js'

import { defaultAccess } from '../auth/defaultAccess.js'
import { databaseKVAdapter } from '../kv/adapters/DatabaseKVAdapter.js'

import { productName } from './product.js'

const defaultCLICommands: CLICommands = {
  build: 'nextbase/cli/builtin#createBuildCommand',
  countDocuments: 'nextbase/cli/builtin#createCountDocumentsCommand',
  countGlobalVersions: 'nextbase/cli/builtin#createCountGlobalVersionsCommand',
  countVersions: 'nextbase/cli/builtin#createCountVersionsCommand',
  createDocuments: 'nextbase/cli/builtin#createCreateDocumentsCommand',
  deleteDocuments: 'nextbase/cli/builtin#createDeleteDocumentsCommand',
  duplicateDocument: 'nextbase/cli/builtin#createDuplicateDocumentCommand',
  findDistinct: 'nextbase/cli/builtin#createFindDistinctCommand',
  findDocuments: 'nextbase/cli/builtin#createFindDocumentsCommand',
  findGlobal: 'nextbase/cli/builtin#createFindGlobalCommand',
  findGlobalVersionByID: 'nextbase/cli/builtin#createFindGlobalVersionByIDCommand',
  findGlobalVersions: 'nextbase/cli/builtin#createFindGlobalVersionsCommand',
  findVersionByID: 'nextbase/cli/builtin#createFindVersionByIDCommand',
  findVersions: 'nextbase/cli/builtin#createFindVersionsCommand',
  'generate:db-schema': 'nextbase/cli/builtin#createGenerateDBSchemaCommand',
  'generate:importmap': 'nextbase/cli/builtin#createGenerateImportMapCommand',
  'generate:types': 'nextbase/cli/builtin#createGenerateTypesCommand',
  getCollectionSchema: 'nextbase/cli/builtin#createGetCollectionSchemaCommand',
  getConfigInfo: 'nextbase/cli/builtin#createGetConfigInfoCommand',
  getGlobalSchema: 'nextbase/cli/builtin#createGetGlobalSchemaCommand',
  help: 'nextbase/cli/builtin#createHelpCommand',
  info: 'nextbase/cli/builtin#createInfoCommand',
  'jobs:handle-schedules': 'nextbase/cli/builtin#createJobsHandleSchedulesCommand',
  'jobs:run': 'nextbase/cli/builtin#createJobsRunCommand',
  migrate: 'nextbase/cli/builtin#createMigrateCommand',
  'migrate:create': 'nextbase/cli/builtin#createMigrateCreateCommand',
  'migrate:down': 'nextbase/cli/builtin#createMigrateDownCommand',
  'migrate:fresh': 'nextbase/cli/builtin#createMigrateFreshCommand',
  'migrate:refresh': 'nextbase/cli/builtin#createMigrateRefreshCommand',
  'migrate:reset': 'nextbase/cli/builtin#createMigrateResetCommand',
  'migrate:status': 'nextbase/cli/builtin#createMigrateStatusCommand',
  restoreGlobalVersion: 'nextbase/cli/builtin#createRestoreGlobalVersionCommand',
  restoreVersion: 'nextbase/cli/builtin#createRestoreVersionCommand',
  run: 'nextbase/cli/builtin#createRunCommand',
  updateDocument: 'nextbase/cli/builtin#createUpdateDocumentCommand',
  updateGlobal: 'nextbase/cli/builtin#createUpdateGlobalCommand',
}

export const addDefaultsToConfig = (config: Config): Config => {
  const admin = config.admin

  config.admin = {
    ...admin,
    avatar: admin?.avatar ?? 'gravatar',
    components: admin?.components ?? {},
    constrainWidth: admin?.constrainWidth ?? false,
    custom: admin?.custom ?? {},
    dateFormat: admin?.dateFormat ?? 'MMMM do yyyy, h:mm a',
    dependencies: admin?.dependencies ?? {},
    importMap: {
      ...admin?.importMap,
      baseDir:
        admin?.importMap?.baseDir ?? `${typeof process?.cwd === 'function' ? process.cwd() : ''}`,
    },
    meta: {
      ...admin?.meta,
      defaultOGImageType: admin?.meta?.defaultOGImageType ?? 'dynamic',
      robots: admin?.meta?.robots === undefined ? 'noindex, nofollow' : admin.meta.robots,
      titleSuffix: admin?.meta?.titleSuffix ?? `- ${productName}`,
    },
    routes: {
      ...admin?.routes,
      account: admin?.routes?.account ?? '/account',
      createFirstUser: admin?.routes?.createFirstUser ?? '/create-first-user',
      forgot: admin?.routes?.forgot ?? '/forgot',
      inactivity: admin?.routes?.inactivity ?? '/logout-inactivity',
      login: admin?.routes?.login ?? '/login',
      logout: admin?.routes?.logout ?? '/logout',
      reset: admin?.routes?.reset ?? '/reset',
      unauthorized: admin?.routes?.unauthorized ?? '/unauthorized',
    },
    theme: admin?.theme ?? 'all',
  }

  if (config.cli !== false) {
    config.cli = {
      ...config.cli,
      commands: {
        ...defaultCLICommands,
        ...config.cli?.commands,
      },
    }
  }
  config.collections = config.collections ?? []
  config.cookiePrefix = config.cookiePrefix || 'nextbase'
  config.cors = config.cors ?? []
  config.csrf = config.csrf ?? []
  config.custom = config.custom ?? {}
  config.defaultDepth = config.defaultDepth ?? 1
  config.defaultMaxTextLength = config.defaultMaxTextLength ?? 40000
  config.endpoints = config.endpoints ?? []
  config.globals = config.globals ?? []
  const graphQL = config.graphQL

  config.graphQL = {
    ...graphQL,
    disableIntrospectionInProduction: graphQL?.disableIntrospectionInProduction ?? true,
    disablePlaygroundInProduction: graphQL?.disablePlaygroundInProduction ?? true,
    maxComplexity: graphQL?.maxComplexity ?? 1000,
    schemaOutputFile:
      graphQL?.schemaOutputFile ??
      `${typeof process?.cwd === 'function' ? process.cwd() : ''}/schema.graphql`,
  }
  config.hooks = config.hooks ?? {}
  config.i18n = config.i18n ?? {}
  config.jobs = {
    deleteJobOnComplete: true,
    ...(config.jobs || {}),
    access: {
      cancel: defaultAccess,
      queue: defaultAccess,
      run: defaultAccess,
      ...(config.jobs?.access || {}),
    },
    processingLease: {
      duration: config.jobs?.processingLease?.duration ?? 20 * 60 * 1000,
      safetyBuffer: config.jobs?.processingLease?.safetyBuffer ?? 30 * 1000,
    },
  }
  config.localization = config.localization ?? false
  config.maxDepth = config.maxDepth ?? 10
  const routes = config.routes

  config.routes = {
    ...routes,
    admin: routes?.admin ?? '/admin',
    api: routes?.api ?? '/api',
    graphQL: routes?.graphQL ?? '/graphql',
    graphQLPlayground: routes?.graphQLPlayground ?? '/graphql-playground',
  }
  config.serverURL = config.serverURL ?? ''
  config.telemetry = config.telemetry ?? false
  const typescript = config.typescript

  config.typescript = {
    ...typescript,
    autoGenerate: typescript?.autoGenerate ?? true,
    outputFile:
      typescript?.outputFile ??
      `${typeof process?.cwd === 'function' ? process.cwd() : ''}/nextbase-types.ts`,
  }
  config.upload = config.upload ?? { transformers: [] }

  config.auth = {
    ...(config.auth || {}),
    jwtOrder: config.auth?.jwtOrder ?? ['JWT', 'Bearer', 'cookie'],
    passwordHashIterations: config.auth?.passwordHashIterations ?? 600000,
  }

  config.kv = config.kv ?? databaseKVAdapter()

  if (config.kv?.kvCollection) {
    config.collections.push(config.kv.kvCollection)
  }

  return config
}
