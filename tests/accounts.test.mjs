import test from 'node:test'
import assert from 'node:assert/strict'
import { usernameOf, accountAlias, validPassword } from '../lib/accounts.ts'

test('a login name is normalized before it becomes a private Auth alias', () => {
  assert.equal(usernameOf('  OcTocDo  '), 'octocdo')
  assert.equal(accountAlias('octocdo'), 'octocdo@accounts.nhaoc.invalid')
  assert.equal(usernameOf('nv.ha_02'), 'nv.ha_02')
  for (const name of ['octocdo\\', 'a@b.com', 'nv..ha', 'nv.', '-abc', 'ab', 'ắnh', 'abc'.repeat(11)]) {
    assert.equal(usernameOf(name), null, name)
  }
})

test('new passwords follow the byte limit without trimming spaces', () => {
  assert.equal(validPassword(' a trailing '), true)
  assert.equal(validPassword('x'.repeat(11)), false)
  assert.equal(validPassword('x'.repeat(72)), true)
  assert.equal(validPassword('ế'.repeat(25)), false)
})
