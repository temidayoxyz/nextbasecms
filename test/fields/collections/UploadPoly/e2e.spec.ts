import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'
import { test } from '__helpers/e2e/playwright.js'
import { openDocDrawer } from '__helpers/e2e/toggleDocDrawer.js'
import path from 'path'
import { wait } from 'nextbase/shared'
import { fileURLToPath } from 'url'

import type { NextbaseTestSDK } from '../../../__helpers/shared/sdk/index.js'
import type { Config } from '../../nextbase-types.js'

import { exactText, gotoAndWaitForForm, saveDocAndAssert } from '../../../__helpers/e2e/helpers.js'
import { AdminUrlUtil } from '../../../__helpers/shared/adminUrlUtil.js'
import { reInitializeDB } from '../../../__helpers/shared/clearAndSeed/reInitializeDB.js'
import { initNextbaseE2ENoConfig } from '../../../__helpers/shared/initNextbaseE2ENoConfig.js'
import { ensureCompilationIsDone } from '../../../__setup/e2e/ensureCompilationIsDone.js'
import { initPage } from '../../../__setup/e2e/initPage.js'
import { POLL_TOPASS_TIMEOUT, TEST_TIMEOUT_LONG } from '../../../playwright.config.js'
import { uploadsPoly } from '../../slugs.js'

const filename = fileURLToPath(import.meta.url)
const currentFolder = path.dirname(filename)
const dirname = path.resolve(currentFolder, '../../')

const { beforeAll, beforeEach, describe } = test

let nextbase: NextbaseTestSDK<Config>
let page: Page
let serverURL: string
// If we want to make this run in parallel: test.describe.configure({ mode: 'parallel' })
let url: AdminUrlUtil

describe('Upload polymorphic', () => {
  beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(TEST_TIMEOUT_LONG)
    ;({ nextbase, serverURL } = await initNextbaseE2ENoConfig<Config>({
      dirname,
      // prebuild,
    }))
    url = new AdminUrlUtil(serverURL, uploadsPoly)

    const context = await browser.newContext()
    ;({ page } = await initPage({ context, serverURL }))
  })
  beforeEach(async () => {
    await reInitializeDB({
      serverURL,
    })

    await ensureCompilationIsDone({ page, serverURL })
  })

  test('should upload in single polymorphic field', async () => {
    await gotoAndWaitForForm(page, url.create)

    const singlePolyButton = page.locator('#field-media button', {
      hasText: exactText('Create New'),
    })
    await singlePolyButton.click()

    const uploadModal = page.locator('.nextbase__modal-item.drawer--is-open')
    await expect(uploadModal).toBeVisible()

    await uploadModal
      .locator('.dropzone input[type="file"]')
      .setInputFiles(path.resolve(dirname, './collections/Upload/nextbase.jpg'))

    const saveButton = uploadModal.locator('#action-save')
    await saveButton.click()

    const mediaPill = page.locator('#field-media .pill')
    await expect(mediaPill).toBeVisible()
    await expect(mediaPill).toContainText('Upload')

    await saveDocAndAssert(page)
  })
})
