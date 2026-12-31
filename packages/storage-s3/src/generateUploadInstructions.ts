import type { S3 } from '@aws-sdk/client-s3'
import type { GenerateUploadInstructions, UploadInstructionsAccess } from 'nextbase'

import { PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { resolveSignedURLKey } from '@nextbasecms/plugin-cloud-storage/utilities'
import { assertClientUploadAllowed, assertUploadInstructionsAccess } from 'nextbase/internal'

interface Args {
  access?: UploadInstructionsAccess
  acl?: 'private' | 'public-read'
  bucket: string
  collectionPrefix: string
  getStorageClient: () => S3
  useCompositePrefixes?: boolean
}

export const generateUploadInstructions = ({
  access,
  acl,
  bucket,
  collectionPrefix,
  getStorageClient,
  useCompositePrefixes = false,
}: Args): GenerateUploadInstructions => {
  return async ({
    collectionSlug,
    docPrefix,
    filename,
    filesize,
    mimeType,
    overrideAccess,
    req,
  }) => {
    if (!overrideAccess) {
      await assertUploadInstructionsAccess({ access, collectionSlug, req })
    }

    assertClientUploadAllowed({
      collection: req.nextbase.collections[collectionSlug]?.config,
      filename,
      mimeType,
    })
    let filesizeLimit = req.nextbase.config.upload.limits?.fileSize

    if (filesizeLimit === Infinity) {
      filesizeLimit = undefined
    }

    const { sanitizedFilename, storageFilePath, uploadReference } = await resolveSignedURLKey({
      collectionPrefix,
      collectionSlug,
      docPrefix,
      filename,
      req,
      useCompositePrefixes,
    })

    const signableHeaders = new Set<string>(['content-type'])

    if (filesizeLimit) {
      // Still force S3 to validate
      signableHeaders.add('content-length')
    }

    const url = await getSignedUrl(
      getStorageClient(),
      new PutObjectCommand({
        ACL: acl,
        Bucket: bucket,
        ContentLength: filesizeLimit ? Math.min(filesize, filesizeLimit) : undefined,
        ContentType: mimeType,
        IfNoneMatch: '*',
        Key: storageFilePath,
      }),
      {
        expiresIn: 600,
        signableHeaders,
      },
    )

    return {
      type: 'http',
      file: {
        filename: sanitizedFilename,
        mimeType,
        size: filesize,
        uploadReference,
      },
      request: {
        headers: {
          'Content-Length': String(filesize),
          'Content-Type': mimeType,
          'If-None-Match': '*',
        },
        method: 'PUT',
        url,
      },
    }
  }
}
