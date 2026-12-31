import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { Project } from 'ts-morph'
import {
  addDatabaseAdapter,
  addStorageAdapter,
  detectNextbaseConfigStructure,
  removeSharp,
} from './nextbase-config'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

describe('detectNextbaseConfigStructure', () => {
  it('successfully detects buildConfig call', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  db: mongooseAdapter({ url: '' }),
  plugins: []
})`,
    )

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(true)
    expect(result.structures?.buildConfigCall).toBeDefined()
  })

  it('fails when buildConfig call not found', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile('nextbase.config.ts', `export default {}`)

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(false)
    expect(result.error?.userMessage).toContain('buildConfig')
    expect(result.error?.technicalDetails).toContain('CallExpression')
  })

  it('detects buildConfig in variable declaration', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

const config = buildConfig({
  db: mongooseAdapter({ url: '' })
})

export default config`,
    )

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(true)
    expect(result.structures?.buildConfigCall).toBeDefined()
  })

  it('detects import alias edge case', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig as createConfig } from 'nextbase'
import { mongooseAdapter } from '@nextbasecms/db-mongodb'

export default createConfig({
  db: mongooseAdapter({ url: '' }),
  collections: [],
})`,
    )

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(true)
    expect(result.edgeCases?.hasImportAlias).toBe(true)
    expect(result.structures?.buildConfigCall).toBeDefined()
  })

  it('detects multiple buildConfig calls', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

const helper = buildConfig({ collections: [] })

export default buildConfig({
  collections: [],
})`,
    )

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(true)
    expect(result.edgeCases?.multipleBuildConfigCalls).toBe(true)
  })

  it('detects other Nextbase imports', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig, CollectionConfig } from 'nextbase'

export default buildConfig({
  collections: [],
})`,
    )

    const result = detectNextbaseConfigStructure(sourceFile)

    expect(result.success).toBe(true)
    expect(result.edgeCases?.hasOtherNextbaseImports).toBe(true)
  })
})

describe('addDatabaseAdapter', () => {
  it.each([
    {
      adapter: 'mongodb' as const,
      adapterName: 'mongooseAdapter',
      packageName: '@nextbasecms/db-mongodb',
    },
    {
      adapter: 'postgres' as const,
      adapterName: 'postgresAdapter',
      packageName: '@nextbasecms/db-postgres',
    },
  ])('adds $adapter adapter with import and config', ({ adapter, adapterName, packageName }) => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: []
})`,
    )

    const result = addDatabaseAdapter({
      sourceFile,
      adapter,
      envVarName: 'DATABASE_URL',
    })

    expect(result.success).toBe(true)
    expect(result.modified).toBe(true)
    expect(result.modifications.length).toBeGreaterThan(0)

    const text = sourceFile.getText()
    expect(text).toMatch(
      new RegExp(`import.*${adapterName}.*from.*${packageName.replace('/', '\\/')}`),
    )
    expect(text).toContain(`db: ${adapterName}`)
    expect(text).toContain('process.env.DATABASE_URL')
  })

  it('replaces existing db adapter', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'
import { mongooseAdapter } from '@nextbasecms/db-mongodb'

export default buildConfig({
  db: mongooseAdapter({ url: '' }),
  collections: []
})`,
    )

    const result = addDatabaseAdapter({
      sourceFile,
      adapter: 'postgres',
      envVarName: 'DATABASE_URL',
    })

    expect(result.success).toBe(true)
    const text = sourceFile.getText()
    expect(text).toMatch(/import.*postgresAdapter.*from.*@nextbasecms\/db-postgres/)
    expect(text).toContain('db: postgresAdapter')
    expect(text).not.toContain('mongooseAdapter')
    expect(text).not.toContain('@nextbasecms/db-mongodb')
  })
})

describe('addStorageAdapter', () => {
  it('adds vercelBlobStorage adapter to storage array, not plugins', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  plugins: []
})`,
    )

    const result = addStorageAdapter({ sourceFile, adapter: 'vercelBlobStorage' })

    expect(result.success).toBe(true)
    expect(result.modified).toBe(true)
    const text = sourceFile.getText()
    expect(text).toMatch(/import.*vercelBlobStorage.*from.*@nextbasecms\/storage-vercel-blob/)
    expect(text).toMatch(/storage: \[\s*vercelBlobStorage\(/)
    expect(text).toContain('plugins: []')
  })

  it('creates storage array if missing', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: []
})`,
    )

    const result = addStorageAdapter({ sourceFile, adapter: 'r2Storage' })

    expect(result.success).toBe(true)
    const text = sourceFile.getText()
    expect(text).toMatch(/storage: \[\s*r2Storage\(/)
    expect(text).not.toContain('plugins')
  })

  it('adds to existing storage array', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  plugins: [
    someOtherPlugin()
  ],
  storage: [
    someOtherStorage()
  ]
})`,
    )

    const result = addStorageAdapter({ sourceFile, adapter: 's3Storage' })

    expect(result.success).toBe(true)
    const text = sourceFile.getText()
    expect(text).toMatch(/plugins: \[\s*someOtherPlugin\(\)\s*\]/)
    expect(text).toMatch(/storage: \[\s*someOtherStorage\(\),\s*s3Storage\(/)
  })

  it('creates valid syntax when the config ends with a trailing comma and comments', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: [],
  plugins,
  // sharp,
})`,
    )

    const result = addStorageAdapter({ sourceFile, adapter: 's3Storage' })

    expect(result.success).toBe(true)
    expect(project.getProgram().getSyntacticDiagnostics(sourceFile)).toHaveLength(0)
    expect(sourceFile.getText()).toMatch(/storage: \[\s*s3Storage\(/)
  })

  it('spreads shorthand storage property', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'
import { storage } from './storage'

export default buildConfig({
  storage,
})`,
    )

    const result = addStorageAdapter({ sourceFile, adapter: 'vercelBlobStorage' })

    expect(result.success).toBe(true)
    const text = sourceFile.getText()
    expect(text).toMatch(/storage: \[\s*\.\.\.storage,\s*vercelBlobStorage\(/)
  })
})

describe('removeSharp', () => {
  it('removes sharp import and property', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'
import sharp from 'sharp'

export default buildConfig({
  sharp,
  collections: []
})`,
    )

    const result = removeSharp(sourceFile)

    expect(result.success).toBe(true)
    expect(result.modified).toBe(true)
    expect(result.modifications.length).toBeGreaterThan(0)
    const text = sourceFile.getText()
    expect(text).not.toContain("import sharp from 'sharp'")
    expect(text).not.toContain('sharp,')
  })

  it('removes sharpTransformer import and empty upload config', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'

export default buildConfig({
  collections: [],
  upload: {
    transformers: [sharpTransformer()],
  },
})`,
    )

    const result = removeSharp(sourceFile)

    expect(result.success).toBe(true)
    expect(result.modified).toBe(true)
    const text = sourceFile.getText()
    expect(text).not.toContain('@nextbasecms/transformer-sharp')
    expect(text).not.toContain('sharpTransformer')
    expect(text).not.toContain('upload')
    expect(text).toContain('collections: []')
  })

  it('keeps other upload transformers and options when removing sharpTransformer', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'
import { sharpTransformer } from '@nextbasecms/transformer-sharp'

export default buildConfig({
  upload: {
    limits: { fileSize: 1000 },
    transformers: [sharpTransformer(), otherTransformer()],
  },
})`,
    )

    const result = removeSharp(sourceFile)

    expect(result.success).toBe(true)
    const text = sourceFile.getText()
    expect(text).not.toContain('sharpTransformer')
    expect(text).toContain('limits: { fileSize: 1000 }')
    expect(text).toMatch(/transformers: \[\s*otherTransformer\(\)\s*\]/)
  })

  it('does nothing if sharp not present', () => {
    const project = new Project({ useInMemoryFileSystem: true })
    const sourceFile = project.createSourceFile(
      'nextbase.config.ts',
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: []
})`,
    )

    const result = removeSharp(sourceFile)

    expect(result.success).toBe(true)
    expect(result.modified).toBe(false)
  })
})

describe('configureNextbaseConfig', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nextbase-test-'))
  })

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('applies all transformations in one call (db + storage)', async () => {
    const filePath = path.join(tempDir, 'nextbase.config.ts')
    fs.writeFileSync(
      filePath,
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: []
})`,
    )

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      db: { type: 'postgres', envVarName: 'DATABASE_URL' },
      formatWithOxfmt: false,
      storage: 'vercelBlobStorage',
    })

    expect(result.success).toBe(true)

    const content = fs.readFileSync(filePath, 'utf-8')
    expect(content).toContain('postgresAdapter')
    expect(content).toContain('vercelBlobStorage')
    expect(content).toContain('DATABASE_URL')
  })

  it('applies db transformation only', async () => {
    const filePath = path.join(tempDir, 'nextbase.config.ts')
    fs.writeFileSync(
      filePath,
      `import { buildConfig } from 'nextbase'

export default buildConfig({
  collections: []
})`,
    )

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      db: { type: 'mongodb', envVarName: 'MONGO_URL' },
      formatWithOxfmt: false,
    })

    expect(result.success).toBe(true)

    const content = fs.readFileSync(filePath, 'utf-8')
    expect(content).toContain('mongooseAdapter')
    expect(content).toContain('MONGO_URL')
  })

  it('applies removeSharp transformation', async () => {
    const filePath = path.join(tempDir, 'nextbase.config.ts')
    fs.writeFileSync(
      filePath,
      `import { buildConfig } from 'nextbase'
import sharp from 'sharp'
import { mongooseAdapter } from '@nextbasecms/db-mongodb'

export default buildConfig({
  db: mongooseAdapter({ url: '' }),
  sharp,
  collections: []
})`,
    )

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      formatWithOxfmt: false,
      removeSharp: true,
    })

    expect(result.success).toBe(true)

    const content = fs.readFileSync(filePath, 'utf-8')
    expect(content).not.toContain("import sharp from 'sharp'")
    expect(content).not.toContain('sharp,')
  })

  it('handles transformation errors gracefully', async () => {
    const filePath = path.join(tempDir, 'nextbase.config.ts')
    fs.writeFileSync(
      filePath,
      `export default {}`, // Invalid structure
    )

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      db: { type: 'postgres', envVarName: 'DATABASE_URL' },
    })

    expect(result.success).toBe(false)
    expect(result.error?.userMessage).toContain('buildConfig')
  })

  it('handles file not found error', async () => {
    const filePath = path.join(tempDir, 'nonexistent.ts')

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      db: { type: 'postgres', envVarName: 'DATABASE_URL' },
    })

    expect(result.success).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('replaces adapter in config file', async () => {
    const filePath = path.join(tempDir, 'nextbase.config.ts')
    fs.writeFileSync(
      filePath,
      `import { buildConfig } from 'nextbase'
import { mongooseAdapter } from '@nextbasecms/db-mongodb'

export default buildConfig({
  db: mongooseAdapter({ url: process.env.DATABASE_URL || '' }),
  collections: []
})`,
    )

    const { configureNextbaseConfig } = await import('./nextbase-config')
    const result = await configureNextbaseConfig(filePath, {
      db: { type: 'postgres', envVarName: 'DATABASE_URL' },
      formatWithOxfmt: false,
    })

    expect(result.success).toBe(true)

    // Verify config was updated
    const content = fs.readFileSync(filePath, 'utf-8')
    expect(content).toContain('postgresAdapter')
    expect(content).toContain('@nextbasecms/db-postgres')
    expect(content).not.toContain('mongooseAdapter')
    expect(content).not.toContain('@nextbasecms/db-mongodb')
  })
})
