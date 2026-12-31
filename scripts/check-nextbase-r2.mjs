import assert from 'node:assert/strict'
import { mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getPlatformProxy } from 'wrangler'
import { uploadFile } from '../packages/storage-r2/src/uploadFile.ts'
import { deleteFile } from '../packages/storage-r2/src/deleteFile.ts'

await using tmp = await mkdtempDisposable(join(tmpdir(), 'nextbase-r2-'))
const configPath = join(tmp.path, 'wrangler.json')
await writeFile(
  configPath,
  JSON.stringify({
    name: 'nextbase-storage-check',
    compatibility_date: '2025-08-15',
    r2_buckets: [{ binding: 'BUCKET', bucket_name: 'sample-media' }],
  }),
)
const proxy = await getPlatformProxy({ configPath, persist: false, remoteBindings: false })
try {
  const bucket = proxy.env.BUCKET
  const storageFilePath = 'media/test.txt'
  const args = { bucket, storageFilePath }
  const mimeType = 'text/plain'
  const buffer = Buffer.from('private:public:private').subarray(8, 14)
  await uploadFile({ ...args, buffer, mimeType })
  const uploaded = await bucket.get(storageFilePath)
  assert.equal(uploaded.httpMetadata.contentType, mimeType)
  assert.equal(await uploaded.text(), 'public')
  await uploadFile({ ...args, buffer: Buffer.alloc(4, 65), mimeType })
  assert.equal(await (await bucket.get(storageFilePath)).text(), 'AAAA')
  await deleteFile(args)
  assert.equal(await bucket.head(storageFilePath), null)
  console.log('R2 upload, sliced bytes, metadata, replacement and deletion passed')
} finally {
  await proxy.dispose()
}
