import { Project } from 'ts-morph'
import { describe, expect, it } from 'vitest'

import { transformTanStackRouter } from './transform-router.js'

function expectSuccessfulTransform(result: ReturnType<typeof transformTanStackRouter>) {
  expect(result.success).toBe(true)

  if (!result.success) {
    throw new Error(result.reason)
  }

  return result
}

function getRouterContent({
  imports = `import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { routeTree } from './routeTree.gen'`,
  properties = `
    routeTree,
    defaultPreload: 'intent',
    scrollRestoration: true,
    context: { auth: undefined! },`,
}: {
  imports?: string
  properties?: string
} = {}) {
  return `${imports}

export function getRouter() {
  const router = createTanStackRouter({${properties}
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
`
}

function getNextbaseSearchImports(content: string) {
  const project = new Project({ useInMemoryFileSystem: true })
  const sourceFile = project.createSourceFile('router.tsx', content)

  return sourceFile
    .getImportDeclarations()
    .filter(
      (declaration) =>
        declaration.getModuleSpecifierValue() === '@nextbasecms/tanstack-start/shared',
    )
    .flatMap((declaration) =>
      declaration.getNamedImports().map((namedImport) => ({
        importedName: namedImport.getName(),
        localName: namedImport.getAliasNode()?.getText() ?? namedImport.getName(),
      })),
    )
}

describe('transformTanStackRouter', () => {
  it('should integrate Nextbase with an aliased official getRouter declaration', () => {
    const content = getRouterContent()

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(result.modified).toBe(true)
    expect(result.content).toContain(
      "import { nextbaseParseSearch, nextbaseStringifySearch } from '@nextbasecms/tanstack-start/shared'",
    )
    expect(result.content).toContain('const router = createTanStackRouter({')
    expect(result.content).toContain('parseSearch: nextbaseParseSearch')
    expect(result.content).toContain('stringifySearch: nextbaseStringifySearch')
    expect(result.content).toContain('routeTree')
    expect(result.content).toContain("defaultPreload: 'intent'")
    expect(result.content).toContain('scrollRestoration: true')
    expect(result.content).toContain('context: { auth: undefined! }')
    expect(result.content).toContain("declare module '@tanstack/react-router'")
    expect(result.content).toContain('router: ReturnType<typeof getRouter>')
  })

  it('should preserve router components and unrelated options', () => {
    const content = getRouterContent({
      properties: `
    routeTree,
    defaultNotFoundComponent: NotFound,
    defaultPendingComponent: Pending,
    defaultPreload: 'viewport',
    trailingSlash: 'always',`,
    })

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(result.content).toContain('defaultNotFoundComponent: NotFound')
    expect(result.content).toContain('defaultPendingComponent: Pending')
    expect(result.content).toContain("defaultPreload: 'viewport'")
    expect(result.content).toContain("trailingSlash: 'always'")
  })

  it('should report an already transformed router as unmodified', () => {
    const firstResult = expectSuccessfulTransform(
      transformTanStackRouter({ content: getRouterContent() }),
    )
    const secondResult = expectSuccessfulTransform(
      transformTanStackRouter({ content: firstResult.content }),
    )

    expect(secondResult).toEqual({ content: firstResult.content, modified: false, success: true })
  })

  it('should not add value bindings to an unrelated type-only Nextbase import', () => {
    const content = getRouterContent({
      imports: `import type { SearchOptions } from '@nextbasecms/tanstack-start/shared'
import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { routeTree } from './routeTree.gen'`,
    })

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(result.content).toContain(
      "import { nextbaseParseSearch, nextbaseStringifySearch } from '@nextbasecms/tanstack-start/shared'",
    )
    expect(result.content).toContain(
      "import type { SearchOptions } from '@nextbasecms/tanstack-start/shared'",
    )
  })

  it('should restore missing Nextbase imports for otherwise configured search options', () => {
    const content = getRouterContent({
      properties: `
    parseSearch: nextbaseParseSearch,
    routeTree,
    stringifySearch: nextbaseStringifySearch,`,
    })

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(result.modified).toBe(true)
    expect(result.content).toContain(
      "import { nextbaseParseSearch, nextbaseStringifySearch } from '@nextbasecms/tanstack-start/shared'",
    )
  })

  it('should reuse aliased Nextbase search imports as the configured identifiers', () => {
    const content = getRouterContent({
      imports: `import { nextbaseParseSearch as parseWithNextbase } from '@nextbasecms/tanstack-start/shared'
import { nextbaseStringifySearch as stringifyWithNextbase } from '@nextbasecms/tanstack-start/shared'
import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { routeTree } from './routeTree.gen'`,
    })

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(result.content).toContain('parseSearch: parseWithNextbase')
    expect(result.content).toContain('stringifySearch: stringifyWithNextbase')
    expect(getNextbaseSearchImports(result.content)).toEqual([
      { importedName: 'nextbaseParseSearch', localName: 'parseWithNextbase' },
      { importedName: 'nextbaseStringifySearch', localName: 'stringifyWithNextbase' },
    ])
  })

  it('should preserve split Nextbase search imports without duplicating bindings', () => {
    const content = getRouterContent({
      imports: `import { nextbaseParseSearch } from '@nextbasecms/tanstack-start/shared'
import { nextbaseStringifySearch } from '@nextbasecms/tanstack-start/shared'
import { createRouter as createTanStackRouter } from '@tanstack/react-router'

import { routeTree } from './routeTree.gen'`,
    })

    const result = expectSuccessfulTransform(transformTanStackRouter({ content }))

    expect(getNextbaseSearchImports(result.content)).toEqual([
      { importedName: 'nextbaseParseSearch', localName: 'nextbaseParseSearch' },
      { importedName: 'nextbaseStringifySearch', localName: 'nextbaseStringifySearch' },
    ])
    expect(result.content).toContain('parseSearch: nextbaseParseSearch')
    expect(result.content).toContain('stringifySearch: nextbaseStringifySearch')
  })

  it.each(['parseSearch', 'stringifySearch'])(
    'should reject an existing non-Nextbase %s option',
    (name) => {
      const content = getRouterContent({
        properties: `
    routeTree,
    ${name}: customSearchSerializer,`,
      })

      const result = transformTanStackRouter({ content })

      expect(result).toEqual({
        reason: `The router already defines a non-Nextbase ${name} option.`,
        success: false,
      })
    },
  )

  it('should reject Nextbase-named search options imported from another module', () => {
    const content = getRouterContent({
      imports: `import { nextbaseParseSearch, nextbaseStringifySearch } from 'custom-search'
import { createRouter } from '@tanstack/react-router'

import { routeTree } from './routeTree.gen'`,
      properties: `
    routeTree,
    parseSearch: nextbaseParseSearch,
    stringifySearch: nextbaseStringifySearch,`,
    }).replaceAll('createTanStackRouter', 'createRouter')

    const result = transformTanStackRouter({ content })

    expect(result).toEqual({
      reason: 'Identifier "nextbaseParseSearch" is already bound incompatibly.',
      success: false,
    })
  })

  it.each([
    ['nextbaseParseSearch', `const nextbaseParseSearch = customSearchSerializer`],
    ['nextbaseStringifySearch', `function nextbaseStringifySearch() { return '' }`],
  ])('should reject an incompatible %s destination binding', (name, binding) => {
    const content = getRouterContent().replace(
      'export function getRouter()',
      `${binding}\n\nexport function getRouter()`,
    )

    const result = transformTanStackRouter({ content })

    expect(result).toEqual({
      reason: `Identifier "${name}" is already bound incompatibly.`,
      success: false,
    })
  })

  it('should reject object spreads that could override search serialization', () => {
    const content = getRouterContent({
      properties: `
    routeTree,
    ...routerOptions,`,
    })

    const result = transformTanStackRouter({ content })

    expect(result).toEqual({
      reason: 'Router object spreads cannot be transformed safely.',
      success: false,
    })
  })

  it('should reject a locally constructed route tree', () => {
    const content = getRouterContent({
      imports: `import { createRouter as createTanStackRouter } from '@tanstack/react-router'

const routeTree = createRouteTree()`,
    })

    const result = transformTanStackRouter({ content })

    expect(result).toEqual({
      reason: 'The routeTree option must reference the generated route tree import.',
      success: false,
    })
  })

  it('should reject multiple createRouter calls', () => {
    const content = `${getRouterContent()}

const otherRouter = createTanStackRouter({ routeTree })
`

    const result = transformTanStackRouter({ content })

    expect(result).toEqual({
      reason: 'Expected exactly one createRouter() call.',
      success: false,
    })
  })
})
