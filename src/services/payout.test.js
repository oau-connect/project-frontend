import assert from 'node:assert/strict'
import test from 'node:test'
import { createPayoutService } from './payout.js'

const savedAccount = {
    configured: true,
    bankCode: '058',
    accountNumberMasked: '****7890',
    accountName: 'Tutor Example',
    verificationStatus: 'unsupported',
    splitPaymentsEnabled: false,
    splitConfigured: false,
}

test('payout settings use the authenticated self-scoped read and save contracts', async () => {
    const calls = []
    const service = createPayoutService({
        requestAuthenticated: async (path, options = {}) => {
            calls.push({ path, options })
            return savedAccount
        },
    })
    const payload = {
        bank_code: '058',
        account_number: '1234567890',
        account_name: 'Tutor Example',
    }

    assert.deepEqual(await service.getAccount(), savedAccount)
    assert.deepEqual(await service.saveAccount(payload), savedAccount)
    assert.deepEqual(calls, [
        { path: '/tutor/payout-account', options: { signal: undefined } },
        { path: '/tutor/payout-account', options: { method: 'POST', body: payload, signal: undefined } },
    ])
})

test('payout service rejects malformed response data and incomplete account payloads', async () => {
    const malformed = createPayoutService({ requestAuthenticated: async () => ({ configured: true }) })
    await assert.rejects(malformed.getAccount(), /supported API structure/)
    await assert.rejects(malformed.saveAccount({ bank_code: '058' }), /are required/)
})
