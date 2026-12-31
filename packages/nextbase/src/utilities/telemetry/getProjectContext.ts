import type { Nextbase } from '../../types/index.js'

export type FigmaProduct = 'make'

export type ProjectCohort = 'cloud' | 'enterprise' | 'figma' | 'oss'

type Args = {
  env?: NodeJS.ProcessEnv
  packages?: string[]
  nextbase: Nextbase
  plugins: string[]
}

export const enterprisePackageNames = new Set([
  '@nextbasecms/ai-model-adapter',
  '@nextbasecms/plugin-ab-testing',
  '@nextbasecms/plugin-admin-only',
  '@nextbasecms/plugin-ai-embeddings',
  '@nextbasecms/plugin-ai-translate',
  '@nextbasecms/plugin-audit-logs',
  '@nextbasecms/plugin-csm',
  '@nextbasecms/plugin-email-builder',
  '@nextbasecms/plugin-environments',
  '@nextbasecms/plugin-oauth2',
  '@nextbasecms/plugin-publication-workflows',
  '@nextbasecms/plugin-visual-editing',
  '@nextbasecms/visual-editing',
])

export const getProjectContext = ({
  env = process.env,
  packages = [],
  nextbase,
  plugins,
}: Args): { figmaProduct?: FigmaProduct; projectCohorts: ProjectCohort[] } => {
  const projectCohorts: ProjectCohort[] = []

  if ([...packages, ...plugins].some((name) => enterprisePackageNames.has(name))) {
    projectCohorts.push('enterprise')
  }

  let figmaProduct: FigmaProduct | undefined

  if (nextbase.config.custom?.figma) {
    projectCohorts.push('figma')

    const isMakeSandbox = env.FIGMA === '1' || env.FIGMA === 'true'
    figmaProduct = isMakeSandbox ? 'make' : undefined
  }

  const hasNextbaseCloudConfig = nextbase.config.globals.some(
    (global) => global.slug === 'nextbase-cloud-instance',
  )

  if (env.NEXTBASE_CLOUD === 'true' && hasNextbaseCloudConfig) {
    projectCohorts.push('cloud')
  }

  if (projectCohorts.length === 0) {
    projectCohorts.push('oss')
  }

  return { figmaProduct, projectCohorts }
}
