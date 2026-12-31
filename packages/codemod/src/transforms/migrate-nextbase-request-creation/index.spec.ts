import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { Project, SyntaxKind, ts } from 'ts-morph'
import { describe, expect, it } from 'vitest'

import { transforms } from '../../registry.js'
import { runTransform } from '../../utils/test-helpers.js'
import { migrateAliasedExports } from '../migrate-aliased-exports/index.js'
import { migrateNextbaseRequestCreation } from './index.js'

const here = dirname(fileURLToPath(import.meta.url))
const fixture = (name: string) => readFile(join(here, name), 'utf8')

describe('migrate-nextbase-request-creation', () => {
  it.each([
    'empty',
    'populated',
    'expression',
    'aliases',
    'internal',
    'comments',
    'shadowed',
    'shorthand',
  ])('should migrate %s imports and calls', async (name) => {
    const source = await fixture(`${name}.input.ts`)
    const output = await fixture(`${name}.output.ts`)

    expect(await runTransform({ source, transform: migrateNextbaseRequestCreation })).toBe(output)
    expect(await runTransform({ source: output, transform: migrateNextbaseRequestCreation })).toBe(
      output,
    )
  })

  it.each(['collision', 'unsupported', 'non-matching'])(
    'should preserve %s source byte for byte and report manual work',
    async (name) => {
      const source = await fixture(`${name}.input.ts`)
      const project = new Project({ useInMemoryFileSystem: true })
      const file = project.createSourceFile('/fixture.ts', source)
      const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

      expect(file.getFullText()).toBe(source)
      expect(result.filesChanged).toEqual([])
      if (name === 'non-matching') {
        expect(result.notes).toBeUndefined()
      } else {
        expect(result.notes?.length).toBeGreaterThan(0)
        expect(result.notes?.every((note) => note.includes('/fixture.ts'))).toBe(true)
        expect(result.notes?.join('\n')).toContain(
          name === 'collision' ? 'collision' : 'Unsupported',
        )
      }
    },
  )

  it.each([
    `const args = { nextbase, user }; const req = createNextbaseRequest(args)`,
    `const args = { nextbase }; const req = createNextbaseRequest({ ...args })`,
    `export const makeRequest = createNextbaseRequest; const req = createNextbaseRequest({ nextbase })`,
    `function build(args: { nextbase: unknown }) { return createNextbaseRequest(args) }`,
  ])('should preserve current request creation: %s', async (body) => {
    const source = `import { createNextbaseRequest } from 'nextbase'\n${body}`
    const project = new Project({ useInMemoryFileSystem: true })
    const file = project.createSourceFile('/current.ts', source)

    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(file.getFullText()).toBe(source)
    expect(result.filesChanged).toEqual([])
    expect(await runTransform({ source, transform: migrateNextbaseRequestCreation })).toBe(source)
  })

  it('should preserve an aliased current request creator with variable arguments', async () => {
    const source = `import { createNextbaseRequest as local } from 'nextbase'
const args = { nextbase, user }
const req = local(args)`

    expect(await runTransform({ source, transform: migrateNextbaseRequestCreation })).toBe(source)
  })

  it('should migrate legacy web request creation with variable arguments', async () => {
    const source = `import { createNextbaseRequest } from 'nextbase'
const args = { config, request }
const req = createNextbaseRequest(args)`

    expect(await runTransform({ source, transform: migrateNextbaseRequestCreation })).toBe(
      `import { createNextbaseRequestFromWebRequest } from 'nextbase'
const args = { config, request }
const req = createNextbaseRequestFromWebRequest(args)`,
    )
  })

  it('should register the transform', () => {
    expect(transforms).toContain(migrateNextbaseRequestCreation)
  })

  it('should preserve nextbase capture, inherited getters, getter order, and unrelated getters', async () => {
    const source = await fixture('getters.input.ts')
    const output = await runTransform({ source, transform: migrateNextbaseRequestCreation })
    const evaluate = (code: string) => {
      const context = {
        createLocalReq: (
          { context, depth, fallbackLocale, locale, req, urlSuffix, user }: Record<string, unknown>,
          nextbase: unknown,
        ) => ({ context, depth, fallbackLocale, locale, req, urlSuffix, user, nextbase }),
        createNextbaseRequest: ({
          context,
          depth,
          fallbackLocale,
          locale,
          nextbase,
          req,
          urlSuffix,
          user,
        }: Record<string, unknown>) => ({
          context,
          depth,
          fallbackLocale,
          locale,
          req,
          urlSuffix,
          user,
          nextbase,
        }),
        observed: undefined,
      }
      const executable = new Project({ useInMemoryFileSystem: true }).createSourceFile(
        'input.ts',
        code,
      )

      executable.getImportDeclarations().forEach((declaration) => declaration.remove())
      runInNewContext(executable.getFullText(), context)

      return context.observed
    }

    expect(output).toContain('createNextbaseRequest(')
    expect(output).not.toContain('...options')
    expect(evaluate(output)).toEqual(evaluate(source))
    expect(evaluate(output)).toEqual({
      request: {
        nextbase: { id: 'original' },
        context: 'context',
        depth: 1,
        fallbackLocale: 'en',
        locale: 'fr',
        req: {},
        urlSuffix: '/path',
        user: 'inherited',
      },
      events: ['context', 'depth', 'fallbackLocale', 'locale', 'req', 'urlSuffix', 'user'],
    })
  })

  it('should keep throwing option getters inside the rejected-Promise boundary', async () => {
    const source = `import { createLocalReq } from 'nextbase'
const options = Object.create(null, { context: { get() { throw new Error('getter') } } })
const nextbase = {}
try {
  globalThis.observed = createLocalReq(options, nextbase).then(() => 'resolved', error => 'rejected:' + error.message)
} catch (error) {
  globalThis.observed = Promise.resolve('threw:' + error.message)
}`
    const output = await runTransform({ source, transform: migrateNextbaseRequestCreation })
    const evaluate = async (code: string) => {
      const context = {
        createLocalReq: async ({ context }: Record<string, unknown>) => context,
        createNextbaseRequest: async ({ context }: Record<string, unknown>) => context,
        observed: undefined,
      }
      const executable = new Project({ useInMemoryFileSystem: true }).createSourceFile(
        'input.ts',
        code,
      )

      executable.getImportDeclarations().forEach((declaration) => declaration.remove())
      runInNewContext(executable.getFullText(), context)

      return await context.observed
    }

    expect(output).toContain('createNextbaseRequest(')
    expect(await evaluate(source)).toBe('rejected:getter')
    expect(await evaluate(output)).toBe('rejected:getter')
  })

  it.each(['CreateLocalReqOptions', 'CreateLocalReqOptions as Options'])(
    'should typecheck options-only annotations from %s without requiring nextbase',
    async (imported) => {
      const local = imported.includes(' as ') ? 'Options' : imported
      const source = `import type { ${imported} } from 'nextbase'\nimport { createLocalReq } from 'nextbase'\nconst options: ${local} = { user: 'user' }\ntype Extra = ${local} & { extra?: boolean }\nconst nextbase = { id: 'nextbase' }\nconst request = createLocalReq(options, nextbase)`
      const output = await runTransform({ source, transform: migrateNextbaseRequestCreation })
      const project = new Project({
        compilerOptions: { strict: true, noEmit: true },
        useInMemoryFileSystem: true,
      })
      const actualHelper = ts.createSourceFile(
        'createNextbaseRequest.ts',
        await readFile(
          join(here, '../../../../nextbase/src/utilities/createNextbaseRequest.ts'),
          'utf8',
        ),
        ts.ScriptTarget.Latest,
        true,
      )
      const args = actualHelper.statements.find(
        (node) => ts.isTypeAliasDeclaration(node) && node.name.text === 'CreateNextbaseRequestArgs',
      )!

      project.createSourceFile(
        '/node_modules/nextbase/index.d.ts',
        `type Nextbase = { id: string }; type RequestContext = Record<string, unknown>; type TypedLocale = string; type TypedFallbackLocale = false | TypedLocale | TypedLocale[]; type NextbaseRequest = Record<string, unknown>; type User = string;\n${args.getText(actualHelper)}\nexport declare function createNextbaseRequest(args: CreateNextbaseRequestArgs): unknown`,
      )
      const file = project.createSourceFile('/output.ts', output)

      expect(
        project.getPreEmitDiagnostics().map((diagnostic) => diagnostic.getMessageText()),
      ).toEqual([])
      expect(
        file.getVariableDeclarationOrThrow('options').getType().getProperty('nextbase'),
      ).toBeUndefined()
      expect(output).toContain(
        `Omit<${local === 'Options' ? 'Options' : 'CreateNextbaseRequestArgs'}, 'nextbase'>`,
      )
    },
  )

  it.each([
    `const options = getOptions(); createLocalReq(getOptions(), nextbase)`,
    `const options = {}; createLocalReq({ user }, nextbase)`,
    `let options = {}; createLocalReq(options, nextbase)`,
    `createLocalReq(options, nextbase)`,
    `function build(options) { return createLocalReq(options, nextbase) }`,
    `const options = { user: 'user' }; createLocalReq(options, nextbase)`,
  ])('should skip unsafe options shapes and bindings: %s', async (body) => {
    const project = new Project({ useInMemoryFileSystem: true })
    const source = `import { createLocalReq } from 'nextbase'\n${body}`
    const file = project.createSourceFile('/unsafe.ts', source)
    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(file.getFullText()).toBe(source)
    expect(result.filesChanged).toEqual([])
    expect(result.notes?.join('\n')).toContain('options')
  })

  it.each([
    `import type { CreateLocalReqOptions } from 'nextbase'\nexport { CreateLocalReqOptions }`,
    `import type { CreateLocalReqOptions } from 'nextbase'\ntype Omit<T, K> = T\nconst options: CreateLocalReqOptions = { user }`,
    `import type { CreateLocalReqOptions } from '../utilities/createLocalReq.js'\nconst options: CreateLocalReqOptions = { user }`,
    `import type { CreateLocalReqOptions } from 'nextbase/dist/utilities/createLocalReq.js'\nconst options: CreateLocalReqOptions = { user }`,
  ])('should skip unsupported options-type usage or import source', async (source) => {
    const project = new Project({ useInMemoryFileSystem: true })
    const file = project.createSourceFile('/types.ts', source)
    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(file.getFullText()).toBe(source)
    expect(result.filesChanged).toEqual([])
    expect(result.notes?.join('\n')).toContain('CreateLocalReqOptions')
  })

  it('should complete the request rename after migrate-aliased-exports', async () => {
    const source = `import { createNextbaseRequest } from '@nextbasecms/next/utilities'\nconst req = createNextbaseRequest(args)`
    const intermediate = await runTransform({ source, transform: migrateAliasedExports })

    expect(intermediate).toBe(
      `import { createNextbaseRequestFromWebRequest as createNextbaseRequest } from 'nextbase'\nconst req = createNextbaseRequest(args)`,
    )

    const output = await runTransform({
      source: intermediate,
      transform: migrateNextbaseRequestCreation,
    })
    const expected = `import { createNextbaseRequestFromWebRequest } from 'nextbase'\nconst req = createNextbaseRequestFromWebRequest(args)`

    expect(output).toBe(expected)
    expect(await runTransform({ source: output, transform: migrateNextbaseRequestCreation })).toBe(
      expected,
    )
  })

  it('should preserve user-authored aliases of createNextbaseRequestFromWebRequest', async () => {
    const source = `import { createNextbaseRequestFromWebRequest as webRequest } from 'nextbase'\nconst req = webRequest(args)`

    expect(await runTransform({ source, transform: migrateNextbaseRequestCreation })).toBe(source)
  })

  it('should preserve behavior when evaluating nextbase mutates the options', async () => {
    const source = await fixture('evaluation-order.input.ts')
    const project = new Project({ useInMemoryFileSystem: true })
    const file = project.createSourceFile('/evaluation-order.ts', source)
    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })
    const output = file.getFullText()
    const evaluate = (code: string) => {
      const context = {
        createLocalReq: (options: { user: string }) => ({ ...options }),
        createNextbaseRequest: (options: { user: string }) => options,
        observed: undefined,
      }
      const executable = new Project({ useInMemoryFileSystem: true }).createSourceFile(
        'input.ts',
        code,
      )

      executable.getImportDeclarations().forEach((declaration) => declaration.remove())
      runInNewContext(executable.getFullText(), context)

      return context.observed
    }

    expect(evaluate(source)).toBe('new')
    expect(evaluate(output)).toBe(evaluate(source))
    expect(output).toBe(source)
    expect(result.filesChanged).toEqual([])
    expect(result.notes?.[0]).toContain('/evaluation-order.ts:')
    expect(result.notes?.[0]).toContain('nextbase argument `(options.user = newUser, nextbase)`')
    expect(result.notes?.[0]).toContain('evaluation order')
  })

  it.each(['getNextbase()', 'holder.nextbase', 'await getNextbase()', '(nextbase)', 'nextbase!'])(
    'should skip the entire binding for nextbase expression %s',
    async (expression) => {
      const project = new Project({ useInMemoryFileSystem: true })
      const source = `import { createLocalReq } from 'nextbase'\nconst safe = createLocalReq({}, nextbase)\nconst req = createLocalReq(options, ${expression})`
      const file = project.createSourceFile('/evaluation-order.ts', source)

      const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

      expect(file.getFullText()).toBe(source)
      expect(result.filesChanged).toEqual([])
      expect(result.notes?.[0]).toContain(`nextbase argument \`${expression}\``)
      expect(result.notes?.[0]).toContain('evaluation order')
    },
  )

  it('should isolate local bindings when dependency exports resolve', async () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const declaration =
      'export declare function createLocalReq(options: unknown, nextbase: unknown): unknown\nexport declare function createNextbaseRequest(args: unknown): unknown'
    const dependency = project.createSourceFile('/node_modules/nextbase/index.d.ts', declaration)
    const matching = project.createSourceFile(
      '/matching.ts',
      `import { createLocalReq, createNextbaseRequest } from 'nextbase'\nconst req = createLocalReq({}, nextbase)\nconst web = createNextbaseRequest(args)`,
    )
    const unsupportedSource = `import { createLocalReq } from 'nextbase'\nconst req = createLocalReq(options)`
    const unsupported = project.createSourceFile('/unsupported.ts', unsupportedSource)

    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(matching.getFullText()).toContain('createNextbaseRequest({ nextbase: nextbase })')
    expect(matching.getFullText()).toContain('createNextbaseRequestFromWebRequest(args)')
    expect(dependency.getFullText()).toBe(declaration)
    expect(unsupported.getFullText()).toBe(unsupportedSource)
    expect(result.filesChanged).toEqual(['/matching.ts'])
    expect(result.notes).toHaveLength(1)
    expect(result.notes?.[0]).toContain('/unsupported.ts:2: Unsupported use')
  })

  it('should report exactly the changed files and rewrite generic direct calls', async () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const file = project.createSourceFile(
      '/matching.ts',
      `import { createLocalReq } from 'nextbase'\nconst req = createLocalReq<User>({}, nextbase)`,
    )
    project.createSourceFile('/unrelated.ts', 'const value = 1')

    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(result).toEqual({ filesChanged: ['/matching.ts'] })
    expect(file.getFullText()).toContain('createNextbaseRequest<User>({ nextbase: nextbase })')
    expect(file.getDescendantsOfKind(SyntaxKind.CallExpression)[0]?.getArguments()).toHaveLength(1)
  })

  it('should migrate a supported alias independently of an unsupported binding', async () => {
    const source = `import { createLocalReq, createLocalReq as local } from 'nextbase'\nconst callback = createLocalReq\nconst req = local({}, nextbase)`

    const output = await runTransform({ source, transform: migrateNextbaseRequestCreation })

    expect(output).toBe(
      `import { createLocalReq, createNextbaseRequest as local } from 'nextbase'\nconst callback = createLocalReq\nconst req = local({ nextbase: nextbase })`,
    )
  })

  it.each([
    'createLocalReq()',
    'createLocalReq({}, nextbase, extra)',
    '(createLocalReq)({}, nextbase)',
    'new createLocalReq({}, nextbase)',
    '({ createLocalReq })',
    'createLocalReq.bind(null)',
    'export { createLocalReq }',
  ])('should leave unsupported use %s and its import unchanged', async (use) => {
    const project = new Project({ useInMemoryFileSystem: true })
    const source = `import { createLocalReq } from 'nextbase'\n${use}`
    const file = project.createSourceFile('/unsupported.ts', source)

    const result = await migrateNextbaseRequestCreation.apply({ packageJsons: [], project })

    expect(file.getFullText()).toBe(source)
    expect(result.filesChanged).toEqual([])
    expect(result.notes?.join('\n')).toContain('Unsupported use of `createLocalReq`')
  })
})
