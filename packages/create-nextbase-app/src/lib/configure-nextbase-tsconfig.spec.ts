import { parse } from 'comment-json'
import fse from 'fs-extra'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { configureNextbaseTsConfig } from './configure-nextbase-tsconfig.js'

describe('configureNextbaseTsConfig', () => {
  let configPath: string
  let nextbaseConfigPath: string
  let projectDir: string

  beforeEach(() => {
    projectDir = fse.mkdtempSync(path.join(os.tmpdir(), 'cpa-nextbase-tsconfig-'))
    configPath = path.join(projectDir, 'tsconfig.json')
    nextbaseConfigPath = path.join(projectDir, 'src/nextbase.config.ts')
  })

  afterEach(() => {
    fse.removeSync(projectDir)
  })

  it('should add the Nextbase alias without changing existing paths', async () => {
    writeTsConfig(`{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}`)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    expect(readTsConfig().compilerOptions.paths).toEqual({
      '@/*': ['./src/*'],
      '@nextbase-config': ['./src/nextbase.config.ts'],
    })
  })

  it('should create paths when compiler options do not define them', async () => {
    writeTsConfig(`{
  "compilerOptions": {
    "strict": true
  }
}`)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    expect(readTsConfig().compilerOptions).toEqual({
      paths: {
        '@nextbase-config': ['./src/nextbase.config.ts'],
      },
      strict: true,
    })
  })

  it('should preserve comments while adding the Nextbase alias', async () => {
    writeTsConfig(`{
  // Keep this compiler explanation.
  "compilerOptions": {
    "paths": {
      // Keep this application alias.
      "@/*": ["./src/*"]
    }
  }
}`)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    const content = fse.readFileSync(configPath, 'utf8')

    expect(content).toContain('// Keep this compiler explanation.')
    expect(content).toContain('// Keep this application alias.')
    expect(readTsConfig().compilerOptions.paths['@nextbase-config']).toEqual([
      './src/nextbase.config.ts',
    ])
  })

  it('should resolve the Nextbase alias relative to a non-default baseUrl', async () => {
    writeTsConfig(`{
  "compilerOptions": {
    "baseUrl": "./src",
    "paths": {}
  }
}`)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    expect(readTsConfig().compilerOptions.paths['@nextbase-config']).toEqual(['./nextbase.config.ts'])
  })

  it('should leave an existing Nextbase alias unchanged', async () => {
    const original = `{
  "compilerOptions": {
    "paths": {
      "@nextbase-config": ["./custom/nextbase.ts"]
    }
  }
}`
    writeTsConfig(original)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    expect(fse.readFileSync(configPath, 'utf8')).toBe(original)
  })

  it('should be idempotent after adding the Nextbase alias', async () => {
    writeTsConfig(`{
  "compilerOptions": {
    "paths": {}
  }
}`)

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })
    const firstResult = fse.readFileSync(configPath, 'utf8')

    await configureNextbaseTsConfig({ configPath, nextbaseConfigPath })

    expect(fse.readFileSync(configPath, 'utf8')).toBe(firstResult)
  })

  function readTsConfig(): {
    compilerOptions: {
      baseUrl?: string
      paths: Record<string, string[]>
      strict?: boolean
    }
  } {
    return parse(fse.readFileSync(configPath, 'utf8')) as {
      compilerOptions: {
        baseUrl?: string
        paths: Record<string, string[]>
        strict?: boolean
      }
    }
  }

  function writeTsConfig(content: string): void {
    fse.writeFileSync(configPath, content)
  }
})
