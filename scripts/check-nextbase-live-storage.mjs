import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'

import { uploadFile as azureUpload } from '../packages/storage-azure/src/uploadFile.ts'
import { deleteFile as azureDelete } from '../packages/storage-azure/src/deleteFile.ts'
import { uploadFile as gcsUpload } from '../packages/storage-gcs/src/uploadFile.ts'
import { deleteFile as gcsDelete } from '../packages/storage-gcs/src/deleteFile.ts'
import { uploadFile as s3Upload } from '../packages/storage-s3/src/uploadFile.ts'
import { deleteFile as s3Delete } from '../packages/storage-s3/src/deleteFile.ts'
import { uploadFile as blobUpload } from '../packages/storage-vercel-blob/src/uploadFile.ts'

const sdk = (provider, name) =>
  createRequire(new URL('../packages/storage-' + provider + '/package.json', import.meta.url))(name)
const { S3 } = sdk('s3', '@aws-sdk/client-s3')
const { BlobServiceClient } = sdk('azure', '@azure/storage-blob')
const { Storage } = sdk('gcs', '@google-cloud/storage')
const blob = sdk('vercel-blob', '@vercel/blob')
const required = {
  s3: ['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'],
  r2: ['R2_ACCOUNT_ID', 'R2_BUCKET', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY'],
  azure: ['AZURE_STORAGE_CONNECTION_STRING', 'AZURE_STORAGE_CONTAINER_NAME'],
  gcs: ['GCS_PROJECT_ID', 'GCS_BUCKET'],
  vercel: ['BLOB_READ_WRITE_TOKEN'],
}
const env = process.env
const mimeType = 'text/plain'

function connect({ provider, storageFilePath }) {
  if (provider === 'azure') {
    const client = BlobServiceClient.fromConnectionString(
      env.AZURE_STORAGE_CONNECTION_STRING,
    ).getContainerClient(env.AZURE_STORAGE_CONTAINER_NAME)
    const args = { client, storageFilePath }
    return {
      write: (buffer) => azureUpload({ ...args, buffer, mimeType }),
      read: () => client.getBlockBlobClient(storageFilePath).downloadToBuffer(),
      remove: () => azureDelete(args),
    }
  }
  if (provider === 'gcs') {
    const client = new Storage({ projectId: env.GCS_PROJECT_ID })
    const bucket = env.GCS_BUCKET
    const args = { client, bucket, storageFilePath }
    return {
      write: (buffer) => gcsUpload({ ...args, buffer, mimeType }),
      read: async () => (await client.bucket(bucket).file(storageFilePath).download())[0],
      remove: () => gcsDelete(args),
    }
  }
  if (provider === 'vercel') {
    const token = env.BLOB_READ_WRITE_TOKEN
    return {
      write: (buffer) =>
        blobUpload({
          access: 'public',
          addRandomSuffix: false,
          storageFilePath,
          token,
          buffer,
          mimeType,
        }),
      read: async () => {
        const result = await blob.get(storageFilePath, { access: 'public', token })
        assert.equal(result?.statusCode, 200)
        return Buffer.from(await new Response(result.stream).arrayBuffer())
      },
      remove: () => blob.del(storageFilePath, { token }),
    }
  }
  const r2 = provider === 'r2'
  if (r2) assert.match(env.R2_ACCOUNT_ID, /^[a-f0-9]{32}$/i)
  const client = new S3({
    region: r2 ? 'auto' : env.S3_REGION,
    endpoint: r2 ? 'https://' + env.R2_ACCOUNT_ID + '.r2.cloudflarestorage.com' : undefined,
    credentials: {
      accessKeyId: r2 ? env.R2_ACCESS_KEY_ID : env.S3_ACCESS_KEY_ID,
      secretAccessKey: r2 ? env.R2_SECRET_ACCESS_KEY : env.S3_SECRET_ACCESS_KEY,
      sessionToken: r2 ? undefined : env.S3_SESSION_TOKEN,
    },
  })
  const bucket = r2 ? env.R2_BUCKET : env.S3_BUCKET
  const args = { client, bucket, storageFilePath }
  return {
    write: (buffer) => s3Upload({ ...args, buffer, mimeType }),
    read: async () => {
      const result = await client.getObject({ Bucket: bucket, Key: storageFilePath })
      return Buffer.from(await result.Body.transformToByteArray())
    },
    remove: () => s3Delete(args),
    close: () => client.destroy(),
  }
}

const args = process.argv.slice(2)
const live = args[0] === '--live'
const providers = live ? args.slice(1) : Object.keys(required)
if (
  (!live && args.length) ||
  !providers.length ||
  providers.some((name) => !Object.hasOwn(required, name))
) {
  throw Error(
    'Choose --live followed by one or more of s3 r2 azure gcs vercel, or omit arguments for preflight',
  )
}
for (const provider of providers) {
  const missing = required[provider].filter((key) => !env[key]?.trim())
  if (
    provider === 'gcs' &&
    env.GOOGLE_APPLICATION_CREDENTIALS &&
    !existsSync(env.GOOGLE_APPLICATION_CREDENTIALS)
  )
    missing.push('GOOGLE_APPLICATION_CREDENTIALS file')
  if (missing.length) {
    console.log(provider, 'missing', missing.join(', '))
    if (live) process.exitCode = 1
    continue
  }
  if (!live) {
    console.log(provider, 'settings present, credentials untested')
    continue
  }
  const storageFilePath = 'nextbase-verification/' + randomUUID() + '.txt'
  const data = Buffer.from('Nextbase CMS storage check')
  let connection
  try {
    connection = connect({ provider, storageFilePath })
    try {
      await connection.write(data)
      assert.deepEqual(await connection.read(), data)
    } finally {
      await connection.remove()
    }
    console.log(provider, 'upload, byte comparison and delete request passed')
  } catch {
    console.error(provider, 'failed. Check permissions and cleanup for', storageFilePath)
    process.exitCode = 1
  } finally {
    connection?.close?.()
  }
}
