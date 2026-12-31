import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import * as path from 'path'
import { formatAdminURL } from 'nextbase/shared'
import { fileURLToPath } from 'url'

import { AdminUrlUtil } from '../__helpers/shared/adminUrlUtil.js'
import { initNextbaseE2ENoConfig } from '../__helpers/shared/initNextbaseE2ENoConfig.js'
import { initPage } from '../__setup/e2e/initPage.js'
import { TEST_TIMEOUT_LONG } from '../playwright.config.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

test.describe('Admin Bar', () => {
  let page: Page
  let url: AdminUrlUtil
  let serverURL: string

  test.beforeAll(async ({ browser }, testInfo) => {
    testInfo.setTimeout(TEST_TIMEOUT_LONG)

    const { nextbase, serverURL: incomingServerURL } = await initNextbaseE2ENoConfig({ dirname })
    url = new AdminUrlUtil(incomingServerURL, 'posts')
    serverURL = incomingServerURL

    const context = await browser.newContext()
    ;({ page } = await initPage({ context, serverURL: incomingServerURL }))
  })

  test('should render admin bar', async () => {
    await page.goto(formatAdminURL({ adminRoute: '/admin-bar', path: '', serverURL }))
    await expect(page.locator('#nextbase-admin-bar')).toBeVisible()
  })
})
