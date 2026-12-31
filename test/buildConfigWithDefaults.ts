import type { Config, SanitizedConfig } from 'nextbase'

import { mcpPlugin } from '@nextbasecms/plugin-mcp'
import {
  AlignFeature,
  BlockquoteFeature,
  BlocksFeature,
  BoldFeature,
  ChecklistFeature,
  HeadingFeature,
  IndentFeature,
  InlineCodeFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  RelationshipFeature,
  StrikethroughFeature,
  SubscriptFeature,
  SuperscriptFeature,
  TreeViewFeature,
  UnderlineFeature,
  UnorderedListFeature,
  UploadFeature,
} from '@nextbasecms/richtext-lexical'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'
import { buildConfig } from 'nextbase'
import { de } from 'nextbase/i18n/de'
import { en } from 'nextbase/i18n/en'
import { es } from 'nextbase/i18n/es'
import sharp from 'sharp'

import { createReInitEndpoint } from './__helpers/shared/clearAndSeed/reInitEndpoint.js'
import { createSeedCommand } from './__helpers/shared/clearAndSeed/seedCommand.js'
import {
  type SeedFunction,
  testDataConfigSymbol,
} from './__helpers/shared/clearAndSeed/testDataConfig.js'
import { localAPIEndpoint } from './__helpers/shared/sdk/endpoint.js'
import { databaseAdapter } from './databaseAdapter.js'
import { testEmailAdapter } from './testEmailAdapter.js'

// process.env.POSTGRES_URL = 'postgres://postgres:postgres@127.0.0.1:5432/nextbasetests'
// process.env.NEXTBASE_DATABASE = 'postgres'
// process.env.NEXTBASE_DATABASE = 'sqlite'

type BuildConfigWithDefaultsArgs = {
  config: Partial<Config>
  disableAutoLogin?: boolean
  disableMCP?: boolean
  seed?: SeedFunction
  suite: string
}

export async function buildConfigWithDefaults({
  config: testConfig,
  disableAutoLogin,
  disableMCP,
  seed,
  suite,
}: BuildConfigWithDefaultsArgs): Promise<SanitizedConfig> {
  const testDataConfig = { seed, suite }
  const config: Config = {
    db: databaseAdapter,
    editor: lexicalEditor({
      features: [
        ParagraphFeature(),
        RelationshipFeature(),
        LinkFeature({
          fields: ({ defaultFields }) => [
            ...defaultFields,
            {
              name: 'description',
              type: 'text',
            },
          ],
        }),
        ChecklistFeature(),
        UnorderedListFeature(),
        OrderedListFeature(),
        AlignFeature(),
        BlockquoteFeature(),
        BoldFeature(),
        ItalicFeature(),
        UploadFeature({
          collections: {
            media: {
              fields: [
                {
                  name: 'alt',
                  type: 'text',
                },
              ],
            },
          },
        }),
        UnderlineFeature(),
        StrikethroughFeature(),
        SubscriptFeature(),
        SuperscriptFeature(),
        InlineCodeFeature(),
        InlineToolbarFeature(),
        TreeViewFeature(),
        HeadingFeature(),
        IndentFeature(),
        BlocksFeature({
          blocks: [
            {
              slug: 'myBlock',
              fields: [
                {
                  name: 'someText',
                  type: 'text',
                },
                {
                  name: 'someTextRequired',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'radios',
                  type: 'radio',
                  options: [
                    {
                      label: 'Option 1',
                      value: 'option1',
                    },
                    {
                      label: 'Option 2',
                      value: 'option2',
                    },
                    {
                      label: 'Option 3',
                      value: 'option3',
                    },
                  ],
                  validate: (value) => {
                    return value !== 'option2' ? true : 'Cannot be option2'
                  },
                },
              ],
            },
          ],
        }),
      ],
    }),
    email: testEmailAdapter,
    secret: 'TEST_SECRET',
    telemetry: false,
    ...testConfig,
    endpoints: [
      localAPIEndpoint,
      createReInitEndpoint(testDataConfig),
      ...(testConfig?.endpoints || []),
    ],
    i18n: {
      supportedLanguages: {
        de,
        en,
        es,
        ...(testConfig?.i18n?.supportedLanguages || {}),
      },
      ...(testConfig?.i18n || {}),
    },
    typescript: {
      declare: {
        ignoreTSError: true,
        ...(testConfig?.typescript?.declare || {}),
      },
      ...testConfig?.typescript,
    },
  }

  if (!config.admin) {
    config.admin = {}
  }

  if (config.admin.autoLogin === undefined) {
    config.admin.autoLogin =
      process.env.NEXTBASE_PUBLIC_DISABLE_AUTO_LOGIN === 'true' || disableAutoLogin
        ? false
        : {
            email: 'dev@nextbase.test',
          }
  }

  if (process.env.NEXTBASE_DISABLE_ADMIN === 'true') {
    if (typeof config.admin !== 'object') {
      config.admin = {}
    }
    config.admin.disable = true
  }

  // Auto-add the MCP plugin so every test suite exercises it. Suites that need
  // to configure it explicitly add their own `mcpPlugin({...})` call.
  const hasMcpPlugin = (config.plugins ?? []).some((p) => p.slug === '@nextbasecms/plugin-mcp')
  if (!disableMCP && !hasMcpPlugin) {
    config.plugins = [...(config.plugins ?? []), mcpPlugin({})]
  }

  // Auto-register the Sharp transformer so every test suite keeps its existing
  // upload-time image processing (variants/resizeOptions/crop/focalPoint).
  // Suites that need to configure `upload.transformers` themselves (e.g. to add
  // a custom slug or fixture transformers) set their own array, which wins here.
  if (!config.upload) {
    config.upload = {}
  }
  if (!config.upload.transformers) {
    config.upload.transformers = [sharpTransformer({ sharp })]
  }

  if (config.cli !== false) {
    config.cli = {
      ...config.cli,
      commands: {
        ...config.cli?.commands,
        seed: createSeedCommand(testDataConfig),
      },
    }
  }

  const sanitizedConfig = await buildConfig(config)

  Object.defineProperty(sanitizedConfig, testDataConfigSymbol, {
    enumerable: false,
    value: testDataConfig,
  })

  return sanitizedConfig
}
