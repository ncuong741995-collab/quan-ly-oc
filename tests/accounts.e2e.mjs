// Use a test shop or disposable staff alias. Remove that Auth user after the run.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { usernameOf } from '../lib/accounts.ts'

const { TEST_BASE_URL, TEST_OWNER_USERNAME, TEST_OWNER_PASSWORD, TEST_STAFF_USERNAME } = process.env
assert.ok(TEST_BASE_URL && TEST_OWNER_USERNAME && TEST_OWNER_PASSWORD && TEST_STAFF_USERNAME,
  'Set TEST_BASE_URL, TEST_OWNER_USERNAME, TEST_OWNER_PASSWORD and TEST_STAFF_USERNAME.')
assert.equal(usernameOf(TEST_STAFF_USERNAME), TEST_STAFF_USERNAME, 'Use a fresh lowercase QA alias.')
assert.notEqual(usernameOf(TEST_OWNER_USERNAME), TEST_STAFF_USERNAME)

const baseURL = new URL(TEST_BASE_URL).origin
const password = () => randomBytes(20).toString('base64url') + '!a7'
const original = password()
const replacement = password()
const verify = expect.configure({ timeout: 30_000 })
const browser = await chromium.launch()

async function login(page, username, secret) {
  await page.goto('/login')
  await page.getByLabel('Tên tài khoản', { exact: true }).fill(username)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
}

try {
  const owner = await browser.newPage({ baseURL })
  await login(owner, TEST_OWNER_USERNAME, TEST_OWNER_PASSWORD)
  await verify(owner.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible()
  await owner.goto('/account')
  await verify(owner.getByRole('heading', { name: 'Quản lý tài khoản' })).toBeVisible()

  const create = owner.getByRole('form', { name: 'Thêm nhân viên' })
  await create.getByLabel('Tên hiển thị').fill('Kiểm thử tài khoản')
  await create.getByLabel('Tên tài khoản').fill(TEST_STAFF_USERNAME)
  await create.getByLabel('Mật khẩu ban đầu').fill(original)
  await create.getByRole('button', { name: 'Thêm tài khoản' }).click()
  await verify(create.getByRole('status')).toContainText('Đã thêm tài khoản')

  const staff = await browser.newPage({ baseURL })
  await login(staff, TEST_STAFF_USERNAME, original)
  await verify(staff.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible()
  await staff.goto('/account')
  await verify(staff.getByRole('heading', { name: 'Tài khoản', exact: true })).toBeVisible()
  await verify(staff.getByRole('form', { name: 'Thêm nhân viên' })).toHaveCount(0)

  const lock = owner.getByRole('button', { name: 'Khóa tài khoản ' + TEST_STAFF_USERNAME, exact: true })
  const unlock = owner.getByRole('button', { name: 'Mở khóa tài khoản ' + TEST_STAFF_USERNAME, exact: true })
  await lock.click()
  await verify(unlock).toBeVisible()
  const denied = await staff.request.post('/api/chat', { data: { messages: [] } })
  assert.equal(denied.status(), 403, 'The locked staff session must lose access immediately.')
  await staff.goto('/orders')
  await verify(staff).toHaveURL(/\/login$/)

  const row = owner.getByRole('article').filter({ hasText: TEST_STAFF_USERNAME })
  await row.getByText('Đặt lại mật khẩu', { exact: true }).click()
  await row.getByLabel('Mật khẩu mới cho ' + TEST_STAFF_USERNAME).fill(replacement)
  await row.getByRole('button', { name: 'Lưu mật khẩu' }).click()
  await verify(row.getByText('Đã đặt mật khẩu mới.', { exact: true })).toBeVisible()
  await unlock.click()
  await verify(lock).toBeVisible()

  const relogin = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } })
  await login(relogin, TEST_STAFF_USERNAME, original)
  await verify(relogin.locator('form').getByRole('alert')).toContainText('Tên tài khoản hoặc mật khẩu chưa đúng')
  await login(relogin, TEST_STAFF_USERNAME, replacement)
  await verify(relogin.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible()
  await lock.click()
  await verify(unlock).toBeVisible()
  console.log('PASS username sign-in, owner provisioning, role isolation, revocation, password reset and reopening.')
} finally {
  await browser.close()
}
