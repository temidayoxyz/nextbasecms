import type { CollectionBeforeChangeHook } from 'nextbase'

import path from 'path'
import { logoutOperation, refreshOperation, saveVersion } from 'nextbase'

// Direct internal import intentionally exercises the upload write guard.
// eslint-disable-next-line nextbase/no-relative-monorepo-imports
import { uploadFiles } from '../../packages/nextbase/src/uploads/uploadFiles.js'
import {
  validationUploadsDir,
  validationWriteTargetGlobalSlug,
  writeTargetsSlug,
} from './shared.js'

export const runWriteAttempt: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'validate') {
    return data
  }

  const targetID = data.targetID as string | undefined

  switch (data.writeAttempt) {
    case 'create':
      await req.nextbase.create({
        collection: writeTargetsSlug,
        data: { title: 'must not be created' },
        disableTransaction: true,
        req,
      })
      break

    case 'delete':
      await req.nextbase.delete({
        id: targetID!,
        collection: writeTargetsSlug,
        disableTransaction: true,
        req,
      })
      break

    case 'deleteMany':
      await req.nextbase.delete({
        collection: writeTargetsSlug,
        disableTransaction: true,
        req,
        where: {
          id: {
            equals: targetID!,
          },
        },
      })
      break

    case 'forgotPassword':
      await req.nextbase.forgotPassword({
        collection: 'users',
        data: { email: 'validation-write-guard-forgot-password@example.com' },
        req,
      })
      break

    case 'jobsHandleSchedules':
      await req.nextbase.jobs.handleSchedules({
        allQueues: true,
        req,
      })
      break

    case 'jobsQueue':
      await req.nextbase.jobs.queue({
        input: {},
        req,
        task: 'validationWriteGuardProbe',
      })
      break

    case 'login':
      await req.nextbase.login({
        collection: 'users',
        data: {
          email: 'validation-write-guard-login@example.com',
          password: 'not-the-real-password',
        },
        req,
      })
      break

    case 'logout':
      await logoutOperation({
        collection: req.nextbase.collections['users']!,
        req,
      })
      break

    case 'refresh':
      await refreshOperation({
        collection: req.nextbase.collections['users']!,
        req,
      })
      break

    case 'resetPassword':
      await req.nextbase.resetPassword({
        collection: 'users',
        data: { password: 'must-not-be-set', token: 'any-token' },
        overrideAccess: true,
        req,
      })
      break

    case 'restoreGlobalVersion':
      await req.nextbase.restoreGlobalVersion({
        id: targetID!,
        slug: validationWriteTargetGlobalSlug,
        req,
      })
      break

    case 'restoreVersion':
      await req.nextbase.restoreVersion({
        id: targetID!,
        collection: writeTargetsSlug,
        disableTransaction: true,
        req,
      })
      break

    case 'update':
      await req.nextbase.update({
        id: targetID!,
        collection: writeTargetsSlug,
        data: { title: 'must not be updated' },
        disableTransaction: true,
        req,
      })
      break

    case 'updateGlobal':
      await req.nextbase.updateGlobal({
        slug: validationWriteTargetGlobalSlug,
        data: {
          title: 'must not be updated',
        },
        req,
      })
      break

    case 'updateMany':
      await req.nextbase.update({
        collection: writeTargetsSlug,
        data: {
          title: 'must not be updated',
        },
        disableTransaction: true,
        req,
        where: {
          id: {
            equals: targetID!,
          },
        },
      })
      break

    case 'upload': {
      const fileData = Buffer.from('must not be uploaded')

      await uploadFiles(
        req.nextbase,
        [
          {
            buffer: fileData,
            path: path.join(validationUploadsDir, 'blocked.txt'),
          },
        ],
        req,
      )
      break
    }

    case 'verifyEmail':
      await req.nextbase.verifyEmail({
        collection: 'users',
        req,
        token: 'any-token',
      })
      break

    case 'version':
      await saveVersion({
        id: targetID,
        collection: req.nextbase.collections[writeTargetsSlug]!.config,
        docWithLocales: {
          id: targetID,
          title: 'must not create a version',
        },
        operation: 'update',
        nextbase: req.nextbase,
        req,
      })
      break
  }

  return data
}
