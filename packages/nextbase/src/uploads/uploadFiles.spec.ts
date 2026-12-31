import type { Nextbase } from '../index.js'
import type { NextbaseRequest } from '../types/index.js'

import { beforeEach, describe, expect, it, vi } from 'vitest'

const copyFileMock = vi.fn().mockResolvedValue(undefined)
const writeFileMock = vi.fn().mockResolvedValue(undefined)

vi.mock('fs/promises', () => ({
  default: {
    copyFile: copyFileMock,
    writeFile: writeFileMock,
  },
}))

const { uploadFiles } = await import('./uploadFiles.js')

describe('uploadFiles', () => {
  const nextbase = { logger: { error: vi.fn() } } as unknown as Nextbase
  const req = {} as unknown as NextbaseRequest

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('writes a buffer entry to disk', async () => {
    const buffer = Buffer.from('hello')

    await uploadFiles(nextbase, [{ buffer, path: '/tmp/media/hello.txt' }], req)

    expect(writeFileMock).toHaveBeenCalledWith('/tmp/media/hello.txt', buffer)
    expect(copyFileMock).not.toHaveBeenCalled()
  })

  it('copies a sourcePath entry directly, without reading it into memory', async () => {
    await uploadFiles(
      nextbase,
      [{ path: '/tmp/media/video.mp4', sourcePath: '/tmp/nextbase-client-upload-abc' }],
      req,
    )

    expect(copyFileMock).toHaveBeenCalledWith(
      '/tmp/nextbase-client-upload-abc',
      '/tmp/media/video.mp4',
    )
    expect(writeFileMock).not.toHaveBeenCalled()
  })
})
