import assert from 'node:assert/strict'
import test from 'node:test'
import { getCurrentAccount, getUser, updateAccount } from './account.js'

test('legacy account lookup never falls back to demo or guest identities', () => {
    assert.equal(getCurrentAccount('student'), null)
    assert.equal(getCurrentAccount('student', 'backend-user-id'), null)
    assert.equal(getUser('student', 'backend-user-id'), null)
    assert.equal(updateAccount('student', { department: 'Science' }, 'backend-user-id'), false)
})
